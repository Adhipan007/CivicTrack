import { Router } from 'express';
import { computeDashboardStats } from '../../src/shared/civicDomain';
import { db } from '../store';
import { AuthenticatedRequest, authenticate, requireRole } from '../security';
import { toActivityLogDTO, toNotificationDTO, toReportDTO } from '../mappers';

export const dashboardRouter = Router();

dashboardRouter.get('/resident', authenticate, (req: AuthenticatedRequest, res) => {
  const userId = req.authUser!._id;
  const myReports = db.getReports().filter((r) => r.residentId === userId);
  const categories = db.getCategories().map((c) => ({ id: c._id, name: c.name }));
  const stats = computeDashboardStats(myReports, categories, []);
  const recentReports = myReports.slice(0, 5).map(toReportDTO);
  const recentNotifications = db
    .getNotificationsByUser(userId)
    .slice(0, 5)
    .map(toNotificationDTO);

  res.json({
    success: true,
    data: {
      totalReports: stats.totalReports,
      openReports: stats.openReports + stats.assignedReports + stats.awaitingInfoReports,
      inProgressReports: stats.inProgressReports,
      resolvedReports: stats.resolvedReports,
      awaitingInfoReports: stats.awaitingInfoReports,
      recentReports,
      recentNotifications,
    },
  });
});

dashboardRouter.get(
  '/staff',
  authenticate,
  requireRole('STAFF', 'ADMIN'),
  (req: AuthenticatedRequest, res) => {
    const reports = db.getReports();
    const categories = db.getCategories().map((c) => ({ id: c._id, name: c.name }));
    const stats = computeDashboardStats(reports, categories, []);
    const assignedToMeCount = reports.filter(
      (r) => r.assignedStaffId === req.authUser!._id && r.status !== 'RESOLVED' && r.status !== 'CLOSED'
    ).length;
    const recentActivities = db.getAllActivityLogs().slice(0, 8).map(toActivityLogDTO);
    const urgentOrOverdue = reports
      .map(toReportDTO)
      .filter((r) => r.overdue || r.priority === 'URGENT')
      .slice(0, 5);

    res.json({
      success: true,
      data: {
        totalReports: stats.totalReports,
        openReports: stats.openReports,
        assignedReports: stats.assignedReports,
        inProgressReports: stats.inProgressReports,
        resolvedReports: stats.resolvedReports,
        overdueReports: stats.overdueReports,
        assignedToMeCount,
        recentActivities,
        priorityQueue: urgentOrOverdue,
      },
    });
  }
);

dashboardRouter.get(
  '/admin',
  authenticate,
  requireRole('ADMIN'),
  (_req: AuthenticatedRequest, res) => {
    const reports = db.getReports();
    const categories = db.getCategories().map((c) => ({ id: c._id, name: c.name }));
    const users = db.getUsers();
    const stats = computeDashboardStats(reports, categories, users);
    const recentActivities = db.getAllActivityLogs().slice(0, 10).map(toActivityLogDTO);

    res.json({
      success: true,
      data: {
        ...stats,
        recentActivities,
      },
    });
  }
);
