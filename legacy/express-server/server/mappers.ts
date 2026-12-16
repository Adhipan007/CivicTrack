import {
  ActivityLogDTO,
  CommentDTO,
  NotificationDTO,
  ReportDTO,
  isOverdueReport,
} from '../src/shared/civicDomain';
import { ActivityLogDoc, CommentDoc, NotificationDoc, ReportDoc } from './types';
import { db } from './store';

export function toReportDTO(report: ReportDoc): ReportDTO {
  const category = db.findCategoryById(report.categoryId);
  const resident = db.findUserById(report.residentId);
  const staff = report.assignedStaffId ? db.findUserById(report.assignedStaffId) : undefined;

  return {
    id: report._id,
    referenceNumber: report.referenceNumber,
    title: report.title,
    description: report.description,
    categoryId: report.categoryId,
    categoryName: category?.name ?? 'General',
    location: report.location,
    latitude: report.latitude,
    longitude: report.longitude,
    imageUrls: report.imageUrls,
    residentId: report.residentId,
    residentName: resident?.fullName ?? 'Resident',
    residentEmail: resident?.email,
    assignedStaffId: report.assignedStaffId,
    assignedStaffName: staff?.fullName ?? null,
    priority: report.priority,
    status: report.status,
    dueDate: report.dueDate,
    overdue: isOverdueReport(report),
    createdAt: report.createdAt,
    updatedAt: report.updatedAt,
    resolvedAt: report.resolvedAt,
  };
}

export function toCommentDTO(comment: CommentDoc): CommentDTO {
  const sender = db.findUserById(comment.senderId);
  return {
    id: comment._id,
    reportId: comment.reportId,
    senderId: comment.senderId,
    senderName: sender?.fullName ?? 'User',
    senderRole: comment.senderRole,
    message: comment.message,
    isClarificationRequest: Boolean(comment.isClarificationRequest),
    createdAt: comment.createdAt,
  };
}

export function toActivityLogDTO(log: ActivityLogDoc): ActivityLogDTO {
  const actor = db.findUserById(log.performedBy);
  const report = db.findReportById(log.reportId);
  return {
    id: log._id,
    reportId: log.reportId,
    reportReference: report?.referenceNumber ?? log.reportId,
    performedBy: log.performedBy,
    performedByName: actor?.fullName ?? 'System',
    performedByRole: actor?.role,
    action: log.action,
    oldValue: log.oldValue,
    newValue: log.newValue,
    description: log.description,
    createdAt: log.createdAt,
  };
}

export function toNotificationDTO(notif: NotificationDoc): NotificationDTO {
  const report = notif.reportId ? db.findReportById(notif.reportId) : undefined;
  return {
    id: notif._id,
    userId: notif.userId,
    reportId: notif.reportId,
    reportReference: report?.referenceNumber ?? null,
    title: notif.title,
    message: notif.message,
    isRead: notif.isRead,
    createdAt: notif.createdAt,
  };
}
