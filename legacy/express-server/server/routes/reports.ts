import { Router } from 'express';
import {
  REPORT_PRIORITIES,
  REPORT_STATUSES,
  ReportPriority,
  ReportStatus,
  canDeleteReportByResident,
  canEditReportByResident,
  computeDueDate,
  isOverdueReport,
  isValidStatusTransition,
  paginateAndSort,
  validateReportInput,
} from '../../src/shared/civicDomain';
import { db } from '../store';
import {
  AuthenticatedRequest,
  authenticate,
  requireRole,
  requireString,
} from '../security';
import { toActivityLogDTO, toCommentDTO, toReportDTO } from '../mappers';
import { uploadIssueImages } from '../upload';

export const reportsRouter = Router();

function filterReportsList(
  reports: ReturnType<typeof toReportDTO>[],
  query: Record<string, unknown>
) {
  let result = reports;
  const search = typeof query.search === 'string' ? query.search.trim().toLowerCase() : '';
  const status = typeof query.status === 'string' ? query.status.toUpperCase() : '';
  const priority = typeof query.priority === 'string' ? query.priority.toUpperCase() : '';
  const categoryId = typeof query.categoryId === 'string' ? query.categoryId.trim() : '';
  const assignedStaffId =
    typeof query.assignedStaffId === 'string' ? query.assignedStaffId.trim() : '';
  const overdueOnly = query.overdue === 'true';

  if (search) {
    result = result.filter(
      (r) =>
        r.referenceNumber.toLowerCase().includes(search) ||
        r.title.toLowerCase().includes(search) ||
        r.location.toLowerCase().includes(search) ||
        (r.residentName ?? '').toLowerCase().includes(search)
    );
  }
  if (status && REPORT_STATUSES.includes(status as ReportStatus)) {
    result = result.filter((r) => r.status === status);
  }
  if (priority && REPORT_PRIORITIES.includes(priority as ReportPriority)) {
    result = result.filter((r) => r.priority === priority);
  }
  if (categoryId) {
    result = result.filter((r) => r.categoryId === categoryId);
  }
  if (assignedStaffId) {
    if (assignedStaffId === 'UNASSIGNED') {
      result = result.filter((r) => !r.assignedStaffId);
    } else {
      result = result.filter((r) => r.assignedStaffId === assignedStaffId);
    }
  }
  if (overdueOnly) {
    result = result.filter((r) => isOverdueReport(r));
  }

  return result;
}

// Public / reference lookup endpoint (returns non-PII status & timeline when public tracking is enabled)
reportsRouter.get('/track/:referenceNumber', (req, res) => {
  const settings = db.getSettings();
  if (!settings.allowPublicTracking) {
    res.status(403).json({ success: false, message: 'Public issue tracking is currently disabled.' });
    return;
  }

  const report = db.findReportByReference(req.params.referenceNumber);
  if (!report) {
    res.status(404).json({
      success: false,
      message: 'No issue found matching that reference number.',
    });
    return;
  }

  const dto = toReportDTO(report);
  const history = db.getActivityByReport(report._id).map(toActivityLogDTO);

  res.json({
    success: true,
    data: {
      id: dto.id,
      referenceNumber: dto.referenceNumber,
      title: dto.title,
      categoryName: dto.categoryName,
      location: dto.location,
      status: dto.status,
      priority: dto.priority,
      overdue: dto.overdue,
      dueDate: dto.dueDate,
      createdAt: dto.createdAt,
      updatedAt: dto.updatedAt,
      resolvedAt: dto.resolvedAt,
      assignedStaffName: dto.assignedStaffName,
      history,
    },
  });
});

// Resident's personal reports
reportsRouter.get('/my', authenticate, (req: AuthenticatedRequest, res) => {
  const mine = db
    .getReports()
    .filter((r) => r.residentId === req.authUser!._id)
    .map(toReportDTO);

  const filtered = filterReportsList(mine, req.query as Record<string, unknown>);
  const page = Number(req.query.page ?? 0);
  const size = Number(req.query.size ?? 10);
  const sortBy = (typeof req.query.sortBy === 'string' ? req.query.sortBy : 'createdAt') as keyof ReturnType<
    typeof toReportDTO
  >;
  const sortDir = req.query.sortDir === 'asc' ? 'asc' : 'desc';

  res.json({
    success: true,
    data: paginateAndSort(filtered, { page, size, sortBy, sortDir }),
  });
});

// Staff / Admin view all reports
reportsRouter.get(
  '/',
  authenticate,
  requireRole('STAFF', 'ADMIN'),
  (req: AuthenticatedRequest, res) => {
    const all = db.getReports().map(toReportDTO);
    const filtered = filterReportsList(all, req.query as Record<string, unknown>);
    const page = Number(req.query.page ?? 0);
    const size = Number(req.query.size ?? 12);
    const sortBy = (typeof req.query.sortBy === 'string' ? req.query.sortBy : 'createdAt') as keyof ReturnType<
      typeof toReportDTO
    >;
    const sortDir = req.query.sortDir === 'asc' ? 'asc' : 'desc';

    res.json({
      success: true,
      data: paginateAndSort(filtered, { page, size, sortBy, sortDir }),
    });
  }
);

// Submit new report with optional photo upload
reportsRouter.post(
  '/',
  authenticate,
  (req: AuthenticatedRequest, res, next) => {
    const contentType = req.headers['content-type'] || '';
    if (contentType.includes('multipart/form-data')) {
      uploadIssueImages.array('images', 4)(req, res, (err) => {
        if (err) {
          res.status(400).json({ success: false, message: err.message || 'Image upload failed.' });
          return;
        }
        next();
      });
    } else {
      next();
    }
  },
  (req: AuthenticatedRequest, res) => {
    const validation = validateReportInput(req.body ?? {});
    if (!validation.valid) {
      res.status(400).json({
        success: false,
        message: 'Please correct the highlighted report fields.',
        errors: validation.errors,
      });
      return;
    }

    const category = db.findCategoryById(String(req.body.categoryId));
    if (!category || !category.active) {
      res.status(400).json({
        success: false,
        message: 'Selected category is invalid or inactive.',
        errors: { categoryId: 'Please choose an active category.' },
      });
      return;
    }

    const files = (req.files as Express.Multer.File[] | undefined) ?? [];
    const settings = db.getSettings();
    if (files.length > settings.maxImagesPerReport) {
      res.status(400).json({
        success: false,
        message: `Maximum ${settings.maxImagesPerReport} photographs allowed per report.`,
      });
      return;
    }
    const uploadedUrls = files.map((f) => `/uploads/${f.filename}`);

    const now = new Date().toISOString();
    const defaultPriority: ReportPriority = 'MEDIUM';
    const referenceNumber = db.nextReferenceNumber();

    const latRaw = req.body.latitude;
    const lngRaw = req.body.longitude;
    const latitude = latRaw !== undefined && latRaw !== null && latRaw !== '' ? Number(latRaw) : null;
    const longitude = lngRaw !== undefined && lngRaw !== null && lngRaw !== '' ? Number(lngRaw) : null;

    const created = db.insertReport({
      _id: db.newId('rep'),
      referenceNumber,
      title: String(req.body.title).trim(),
      description: String(req.body.description).trim(),
      categoryId: category._id,
      location: String(req.body.location).trim(),
      latitude,
      longitude,
      imageUrls: uploadedUrls,
      residentId: req.authUser!._id,
      assignedStaffId: null,
      priority: defaultPriority,
      status: 'OPEN',
      dueDate: computeDueDate(now, defaultPriority, settings),
      createdAt: now,
      updatedAt: now,
      resolvedAt: null,
    });

    db.insertActivityLog({
      _id: db.newId('act'),
      reportId: created._id,
      performedBy: req.authUser!._id,
      action: 'REPORT_CREATED',
      oldValue: null,
      newValue: 'OPEN',
      description: `Submitted issue ${created.referenceNumber} in ${category.name}.`,
      createdAt: now,
    });

    // Notify active staff members of incoming report
    for (const staff of db.getUsers().filter((u) => u.role === 'STAFF' && u.accountStatus === 'ACTIVE')) {
      db.insertNotification({
        _id: db.newId('not'),
        userId: staff._id,
        reportId: created._id,
        title: `New report ${created.referenceNumber}`,
        message: `${req.authUser!.fullName} reported "${created.title}" at ${created.location}.`,
        isRead: false,
        createdAt: now,
      });
    }

    res.status(201).json({
      success: true,
      message: `Issue ${created.referenceNumber} submitted successfully.`,
      data: toReportDTO(created),
    });
  }
);

// Report details (ownership enforced for RESIDENT)
reportsRouter.get('/:id', authenticate, (req: AuthenticatedRequest, res) => {
  const report = db.findReportById(req.params.id);
  if (!report) {
    res.status(404).json({ success: false, message: 'Report not found.' });
    return;
  }

  if (req.authUser!.role === 'RESIDENT' && report.residentId !== req.authUser!._id) {
    res.status(403).json({ success: false, message: 'You are not authorized to view this report.' });
    return;
  }

  res.json({ success: true, data: toReportDTO(report) });
});

// Resident edit eligible report (or Admin)
reportsRouter.put('/:id', authenticate, (req: AuthenticatedRequest, res) => {
  const report = db.findReportById(req.params.id);
  if (!report) {
    res.status(404).json({ success: false, message: 'Report not found.' });
    return;
  }

  const user = req.authUser!;
  if (user.role === 'RESIDENT' && !canEditReportByResident(report, user._id)) {
    res.status(403).json({
      success: false,
      message: 'Only your Open or Awaiting Information reports can be edited.',
    });
    return;
  }

  const validation = validateReportInput({
    title: req.body?.title ?? report.title,
    description: req.body?.description ?? report.description,
    categoryId: req.body?.categoryId ?? report.categoryId,
    location: req.body?.location ?? report.location,
  });

  if (!validation.valid) {
    res.status(400).json({
      success: false,
      message: 'Validation failed.',
      errors: validation.errors,
    });
    return;
  }

  const nextCategory = db.findCategoryById(String(req.body?.categoryId ?? report.categoryId));
  if (!nextCategory) {
    res.status(400).json({ success: false, message: 'Invalid category.' });
    return;
  }

  const updated = db.updateReport(report._id, {
    title: String(req.body?.title ?? report.title).trim(),
    description: String(req.body?.description ?? report.description).trim(),
    categoryId: nextCategory._id,
    location: String(req.body?.location ?? report.location).trim(),
  })!;

  db.insertActivityLog({
    _id: db.newId('act'),
    reportId: updated._id,
    performedBy: user._id,
    action: 'REPORT_UPDATED',
    oldValue: null,
    newValue: null,
    description: `${user.fullName} updated report details.`,
    createdAt: new Date().toISOString(),
  });

  res.json({ success: true, message: 'Report updated successfully.', data: toReportDTO(updated) });
});

// Delete report (Resident own OPEN only, or Admin)
reportsRouter.delete('/:id', authenticate, (req: AuthenticatedRequest, res) => {
  const report = db.findReportById(req.params.id);
  if (!report) {
    res.status(404).json({ success: false, message: 'Report not found.' });
    return;
  }

  const user = req.authUser!;
  if (user.role === 'STAFF') {
    res.status(403).json({ success: false, message: 'Staff cannot delete citizen reports.' });
    return;
  }
  if (user.role === 'RESIDENT' && !canDeleteReportByResident(report, user._id)) {
    res.status(403).json({
      success: false,
      message: 'Only your own OPEN reports can be withdrawn.',
    });
    return;
  }

  db.deleteReport(report._id);
  res.json({ success: true, message: 'Report deleted successfully.' });
});

// Assign staff member (STAFF / ADMIN)
reportsRouter.put(
  '/:id/assign',
  authenticate,
  requireRole('STAFF', 'ADMIN'),
  (req: AuthenticatedRequest, res) => {
    const report = db.findReportById(req.params.id);
    if (!report) {
      res.status(404).json({ success: false, message: 'Report not found.' });
      return;
    }

    const staffId = requireString(req.body?.assignedStaffId);
    if (!staffId) {
      res.status(400).json({ success: false, message: 'Please select a staff member to assign.' });
      return;
    }

    const staff = db.findUserById(staffId);
    if (!staff || (staff.role !== 'STAFF' && staff.role !== 'ADMIN') || staff.accountStatus !== 'ACTIVE') {
      res.status(400).json({ success: false, message: 'Selected assignee must be an active staff account.' });
      return;
    }

    const prevStaff = report.assignedStaffId ? db.findUserById(report.assignedStaffId)?.fullName : 'Unassigned';
    const nextStatus: ReportStatus = report.status === 'OPEN' ? 'ASSIGNED' : report.status;
    const now = new Date().toISOString();

    const updated = db.updateReport(report._id, {
      assignedStaffId: staff._id,
      status: nextStatus,
    })!;

    db.insertActivityLog({
      _id: db.newId('act'),
      reportId: updated._id,
      performedBy: req.authUser!._id,
      action: 'ASSIGNED_STAFF',
      oldValue: prevStaff ?? 'Unassigned',
      newValue: staff.fullName,
      description: `Assigned issue to ${staff.fullName}.`,
      createdAt: now,
    });

    db.insertNotification({
      _id: db.newId('not'),
      userId: report.residentId,
      reportId: updated._id,
      title: `${updated.referenceNumber} assigned to ${staff.fullName}`,
      message: `Your report "${updated.title}" has been assigned for review.`,
      isRead: false,
      createdAt: now,
    });

    if (staff._id !== req.authUser!._id) {
      db.insertNotification({
        _id: db.newId('not'),
        userId: staff._id,
        reportId: updated._id,
        title: `Assigned: ${updated.referenceNumber}`,
        message: `${req.authUser!.fullName} assigned "${updated.title}" to you.`,
        isRead: false,
        createdAt: now,
      });
    }

    res.json({
      success: true,
      message: `Assigned to ${staff.fullName}.`,
      data: toReportDTO(updated),
    });
  }
);

// Set priority (STAFF / ADMIN)
reportsRouter.put(
  '/:id/priority',
  authenticate,
  requireRole('STAFF', 'ADMIN'),
  (req: AuthenticatedRequest, res) => {
    const report = db.findReportById(req.params.id);
    if (!report) {
      res.status(404).json({ success: false, message: 'Report not found.' });
      return;
    }

    const priorityRaw = typeof req.body?.priority === 'string' ? req.body.priority.toUpperCase() : '';
    if (!REPORT_PRIORITIES.includes(priorityRaw as ReportPriority)) {
      res.status(400).json({ success: false, message: 'Invalid priority value.' });
      return;
    }

    const nextPriority = priorityRaw as ReportPriority;
    const prevPriority = report.priority;
    const settings = db.getSettings();
    const nextDueDate = computeDueDate(report.createdAt, nextPriority, settings);

    const updated = db.updateReport(report._id, {
      priority: nextPriority,
      dueDate: nextDueDate,
    })!;

    db.insertActivityLog({
      _id: db.newId('act'),
      reportId: updated._id,
      performedBy: req.authUser!._id,
      action: 'PRIORITY_UPDATED',
      oldValue: prevPriority,
      newValue: nextPriority,
      description: `Changed priority from ${prevPriority} to ${nextPriority}.`,
      createdAt: new Date().toISOString(),
    });

    res.json({
      success: true,
      message: `Priority updated to ${nextPriority}.`,
      data: toReportDTO(updated),
    });
  }
);

// Update status (STAFF / ADMIN)
reportsRouter.put(
  '/:id/status',
  authenticate,
  requireRole('STAFF', 'ADMIN'),
  (req: AuthenticatedRequest, res) => {
    const report = db.findReportById(req.params.id);
    if (!report) {
      res.status(404).json({ success: false, message: 'Report not found.' });
      return;
    }

    const statusRaw = typeof req.body?.status === 'string' ? req.body.status.toUpperCase() : '';
    const note = typeof req.body?.note === 'string' ? req.body.note.trim() : '';

    if (!REPORT_STATUSES.includes(statusRaw as ReportStatus)) {
      res.status(400).json({ success: false, message: 'Invalid report status.' });
      return;
    }

    const nextStatus = statusRaw as ReportStatus;
    if (!isValidStatusTransition(report.status, nextStatus)) {
      res.status(400).json({
        success: false,
        message: `Cannot transition report from ${report.status} to ${nextStatus}.`,
      });
      return;
    }

    const prevStatus = report.status;
    const now = new Date().toISOString();
    const resolvedAt =
      nextStatus === 'RESOLVED' ? now : nextStatus === 'IN_PROGRESS' ? null : report.resolvedAt;

    const updated = db.updateReport(report._id, {
      status: nextStatus,
      resolvedAt,
    })!;

    const action =
      nextStatus === 'RESOLVED'
        ? 'REPORT_RESOLVED'
        : nextStatus === 'AWAITING_INFORMATION'
        ? 'CLARIFICATION_REQUESTED'
        : 'STATUS_CHANGED';

    db.insertActivityLog({
      _id: db.newId('act'),
      reportId: updated._id,
      performedBy: req.authUser!._id,
      action,
      oldValue: prevStatus,
      newValue: nextStatus,
      description: note || `Updated status from ${prevStatus} to ${nextStatus}.`,
      createdAt: now,
    });

    db.insertNotification({
      _id: db.newId('not'),
      userId: report.residentId,
      reportId: updated._id,
      title: `${updated.referenceNumber} status: ${nextStatus.replace(/_/g, ' ')}`,
      message: note
        ? `${req.authUser!.fullName} updated your report: "${note}"`
        : `Your report "${updated.title}" moved from ${prevStatus} to ${nextStatus}.`,
      isRead: false,
      createdAt: now,
    });

    res.json({
      success: true,
      message: `Report status updated to ${nextStatus}.`,
      data: toReportDTO(updated),
    });
  }
);

// Comments (GET / POST)
reportsRouter.get('/:id/comments', authenticate, (req: AuthenticatedRequest, res) => {
  const report = db.findReportById(req.params.id);
  if (!report) {
    res.status(404).json({ success: false, message: 'Report not found.' });
    return;
  }

  if (req.authUser!.role === 'RESIDENT' && report.residentId !== req.authUser!._id) {
    res.status(403).json({ success: false, message: 'Access denied.' });
    return;
  }

  const comments = db.getCommentsByReport(report._id).map(toCommentDTO);
  res.json({ success: true, data: comments });
});

reportsRouter.post('/:id/comments', authenticate, (req: AuthenticatedRequest, res) => {
  const report = db.findReportById(req.params.id);
  if (!report) {
    res.status(404).json({ success: false, message: 'Report not found.' });
    return;
  }

  const user = req.authUser!;
  if (user.role === 'RESIDENT' && report.residentId !== user._id) {
    res.status(403).json({ success: false, message: 'You cannot comment on another resident report.' });
    return;
  }

  const message = requireString(req.body?.message);
  if (!message || message.length > 1500) {
    res.status(400).json({ success: false, message: 'Comment message must be between 1 and 1500 characters.' });
    return;
  }

  const requestInfo =
    (user.role === 'STAFF' || user.role === 'ADMIN') && Boolean(req.body?.requestInformation);
  const now = new Date().toISOString();

  const comment = db.insertComment({
    _id: db.newId('cmt'),
    reportId: report._id,
    senderId: user._id,
    senderRole: user.role,
    message,
    isClarificationRequest: requestInfo,
    createdAt: now,
  });

  if (requestInfo && report.status !== 'AWAITING_INFORMATION') {
    const prevStatus = report.status;
    db.updateReport(report._id, { status: 'AWAITING_INFORMATION' });
    db.insertActivityLog({
      _id: db.newId('act'),
      reportId: report._id,
      performedBy: user._id,
      action: 'CLARIFICATION_REQUESTED',
      oldValue: prevStatus,
      newValue: 'AWAITING_INFORMATION',
      description: `Requested additional information from resident.`,
      createdAt: now,
    });
  } else if (user.role === 'RESIDENT' && report.status === 'AWAITING_INFORMATION') {
    db.updateReport(report._id, { status: report.assignedStaffId ? 'IN_PROGRESS' : 'OPEN' });
    db.insertActivityLog({
      _id: db.newId('act'),
      reportId: report._id,
      performedBy: user._id,
      action: 'RESIDENT_RESPONDED',
      oldValue: 'AWAITING_INFORMATION',
      newValue: report.assignedStaffId ? 'IN_PROGRESS' : 'OPEN',
      description: 'Resident replied to clarification request.',
      createdAt: now,
    });
  } else {
    db.insertActivityLog({
      _id: db.newId('act'),
      reportId: report._id,
      performedBy: user._id,
      action: 'COMMENT_ADDED',
      oldValue: null,
      newValue: null,
      description: `${user.fullName} posted a message.`,
      createdAt: now,
    });
  }

  // Send notification to counterpart
  if (user.role === 'RESIDENT') {
    if (report.assignedStaffId) {
      db.insertNotification({
        _id: db.newId('not'),
        userId: report.assignedStaffId,
        reportId: report._id,
        title: `Resident reply on ${report.referenceNumber}`,
        message: `${user.fullName}: "${message.slice(0, 110)}"`,
        isRead: false,
        createdAt: now,
      });
    }
  } else {
    db.insertNotification({
      _id: db.newId('not'),
      userId: report.residentId,
      reportId: report._id,
      title: requestInfo
        ? `Information requested on ${report.referenceNumber}`
        : `New staff update on ${report.referenceNumber}`,
      message: `${user.fullName}: "${message.slice(0, 110)}"`,
      isRead: false,
      createdAt: now,
    });
  }

  res.status(201).json({
    success: true,
    message: 'Comment posted.',
    data: toCommentDTO(comment),
  });
});

// Report Activity History
reportsRouter.get('/:id/history', authenticate, (req: AuthenticatedRequest, res) => {
  const report = db.findReportById(req.params.id);
  if (!report) {
    res.status(404).json({ success: false, message: 'Report not found.' });
    return;
  }

  if (req.authUser!.role === 'RESIDENT' && report.residentId !== req.authUser!._id) {
    res.status(403).json({ success: false, message: 'Access denied.' });
    return;
  }

  const history = db.getActivityByReport(report._id).map(toActivityLogDTO);
  res.json({ success: true, data: history });
});
