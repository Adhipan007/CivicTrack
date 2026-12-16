import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCheck } from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { EmptyState, ErrorBanner, TableSkeleton } from '../../components/FeedbackStates';
import { NotificationDTO } from '../../shared/civicDomain';
import { notificationService } from '../../services/civicService';
import { extractApiError } from '../../services/api';
import { formatDateTime } from '../../utils/format';

export function NotificationsPage() {
  const [items, setItems] = useState<NotificationDTO[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await notificationService.list();
      setItems(res.notifications);
      setUnreadCount(res.unreadCount);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load notifications.').message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const markOne = async (id: string) => {
    try {
      await notificationService.markRead(id);
      setItems((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch (err) {
      setError(extractApiError(err, 'Failed to mark notification as read.').message);
    }
  };

  const markAll = async () => {
    try {
      await notificationService.markAllRead();
      setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch (err) {
      setError(extractApiError(err, 'Failed to mark notifications as read.').message);
    }
  };

  return (
    <DashboardLayout
      title="Notifications"
      breadcrumb="Workspace / Notifications"
      primaryAction={
        unreadCount > 0 ? (
          <button
            type="button"
            onClick={() => void markAll()}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <CheckCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">Mark all read ({unreadCount})</span>
            <span className="sm:hidden">Read all ({unreadCount})</span>
          </button>
        ) : undefined
      }
    >
      {error && <ErrorBanner message={error} onRetry={() => void load()} />}

      {loading ? (
        <TableSkeleton rows={5} />
      ) : items.length === 0 ? (
        <EmptyState
          title="All caught up"
          description="Updates on report assignments, staff clarifications, and issue resolutions will appear here."
        />
      ) : (
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white divide-y divide-slate-200">
          {items.map((n) => (
            <div
              key={n.id}
              className={`flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-start sm:justify-between sm:px-5 ${
                !n.isRead ? 'bg-blue-50/40' : 'bg-white'
              }`}
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-sm font-semibold text-slate-900">{n.title}</h2>
                  {!n.isRead && (
                    <span className="rounded bg-blue-100 px-1.5 py-0.5 text-[11px] font-medium text-blue-800">
                      Unread
                    </span>
                  )}
                </div>
                <p className="mt-1 text-sm text-slate-600">{n.message}</p>
                <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
                  {formatDateTime(n.createdAt)}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                {n.reportId && (
                  <Link
                    to={`/reports/${n.reportId}`}
                    onClick={() => {
                      if (!n.isRead) void markOne(n.id);
                    }}
                    className="inline-flex min-h-[40px] items-center text-xs font-medium text-blue-700 hover:underline"
                  >
                    Open Report →
                  </Link>
                )}
                {!n.isRead && (
                  <button
                    type="button"
                    onClick={() => void markOne(n.id)}
                    className="min-h-[40px] rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Mark read
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
