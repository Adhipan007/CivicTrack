import { Router } from 'express';
import { paginateAndSort } from '../../src/shared/civicDomain';
import { db } from '../store';
import { AuthenticatedRequest, authenticate, requireRole, requireString } from '../security';
import { toActivityLogDTO } from '../mappers';

export const adminRouter = Router();

adminRouter.get(
  '/audit-logs',
  authenticate,
  requireRole('ADMIN', 'STAFF'),
  (req: AuthenticatedRequest, res) => {
    const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
    const action = typeof req.query.action === 'string' ? req.query.action.trim().toUpperCase() : '';
    const page = Number(req.query.page ?? 0);
    const size = Number(req.query.size ?? 20);

    let logs = db.getAllActivityLogs().map(toActivityLogDTO);

    if (action) {
      logs = logs.filter((l) => l.action === action);
    }
    if (search) {
      logs = logs.filter(
        (l) =>
          (l.reportReference ?? '').toLowerCase().includes(search) ||
          (l.performedByName ?? '').toLowerCase().includes(search) ||
          l.description.toLowerCase().includes(search)
      );
    }

    res.json({
      success: true,
      data: paginateAndSort(logs, { page, size, sortBy: 'createdAt', sortDir: 'desc' }),
    });
  }
);

adminRouter.get('/settings', authenticate, requireRole('ADMIN'), (_req, res) => {
  res.json({ success: true, data: db.getSettings() });
});

adminRouter.put('/settings', authenticate, requireRole('ADMIN'), (req, res) => {
  const municipalityName = requireString(req.body?.municipalityName);
  const defaultSlaDays = Number(req.body?.defaultSlaDays);
  const highSlaDays = Number(req.body?.highSlaDays);
  const urgentSlaDays = Number(req.body?.urgentSlaDays);
  const maxImagesPerReport = Number(req.body?.maxImagesPerReport);
  const allowPublicTracking =
    typeof req.body?.allowPublicTracking === 'boolean' ? req.body.allowPublicTracking : true;

  if (
    !municipalityName ||
    Number.isNaN(defaultSlaDays) ||
    defaultSlaDays < 1 ||
    defaultSlaDays > 60 ||
    Number.isNaN(highSlaDays) ||
    highSlaDays < 1 ||
    highSlaDays > 30 ||
    Number.isNaN(urgentSlaDays) ||
    urgentSlaDays < 1 ||
    urgentSlaDays > 14 ||
    Number.isNaN(maxImagesPerReport) ||
    maxImagesPerReport < 1 ||
    maxImagesPerReport > 8
  ) {
    res.status(400).json({
      success: false,
      message: 'Please provide valid municipality name and SLA / upload limits.',
    });
    return;
  }

  const updated = db.updateSettings({
    municipalityName,
    defaultSlaDays,
    highSlaDays,
    urgentSlaDays,
    allowPublicTracking,
    maxImagesPerReport,
  });

  res.json({
    success: true,
    message: 'Operational settings saved.',
    data: updated,
  });
});
