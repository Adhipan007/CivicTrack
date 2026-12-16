import { Router } from 'express';
import { db } from '../store';
import { AuthenticatedRequest, authenticate } from '../security';
import { toNotificationDTO } from '../mappers';

export const notificationsRouter = Router();

notificationsRouter.get('/', authenticate, (req: AuthenticatedRequest, res) => {
  const items = db
    .getNotificationsByUser(req.authUser!._id)
    .map(toNotificationDTO);
  const unreadCount = items.filter((n) => !n.isRead).length;

  res.json({
    success: true,
    data: {
      notifications: items,
      unreadCount,
    },
  });
});

notificationsRouter.put('/read-all', authenticate, (req: AuthenticatedRequest, res) => {
  db.markAllNotificationsRead(req.authUser!._id);
  res.json({ success: true, message: 'All notifications marked as read.' });
});

notificationsRouter.put('/:id/read', authenticate, (req: AuthenticatedRequest, res) => {
  const notif = db.findNotificationById(req.params.id);
  if (!notif) {
    res.status(404).json({ success: false, message: 'Notification not found.' });
    return;
  }
  if (notif.userId !== req.authUser!._id) {
    res.status(403).json({ success: false, message: 'Access denied.' });
    return;
  }
  const updated = db.markNotificationRead(notif._id)!;
  res.json({
    success: true,
    message: 'Notification marked as read.',
    data: toNotificationDTO(updated),
  });
});
