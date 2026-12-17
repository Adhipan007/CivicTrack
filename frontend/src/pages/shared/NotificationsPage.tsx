import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCheck,
  Bell,
  BellRing,
  ArrowRight,
  Clock3,
  Sparkles,
  Inbox,
} from 'lucide-react';
import { motion } from 'motion/react';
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
            className="btn btn-outline min-h-[44px] px-3 py-2 text-xs whitespace-nowrap shrink-0"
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
        <>
          {/* ── Summary hero ─────────────────────────────── */}
          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="relative overflow-hidden rounded-3xl border border-border p-5 sm:p-6"
          >
            <div aria-hidden="true" className="absolute inset-0 bg-mesh-cool" />
            <div aria-hidden="true" className="absolute inset-0 bg-grid opacity-30" />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-14 -top-14 h-48 w-48 rounded-full bg-brand-400/40 blur-3xl animate-drift-blob"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-16 -left-12 h-48 w-48 rounded-full bg-accent-400/40 blur-3xl animate-drift-blob"
              style={{ animationDelay: '3s' }}
            />

            <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/80 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-brand-700 backdrop-blur">
                  <BellRing className="h-3 w-3" aria-hidden="true" />
                  Activity inbox
                </span>
                <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-ink-900 text-balance">
                  Stay up to date on every report
                </h2>
                <p className="mt-1 max-w-md text-sm text-ink-600 text-pretty">
                  Status changes, staff clarifications, and resolution updates appear here in
                  real time.
                </p>
              </div>

              <div className="perspective-1200 shrink-0">
                <div className="card-3d flex items-center gap-3 rounded-2xl border border-white/70 bg-white/85 px-4 py-3 shadow-lift backdrop-blur">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-brand-emerald text-white shadow-glow">
                    <Inbox className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">
                      Unread
                    </p>
                    <p className="font-display text-2xl font-bold leading-none text-ink-900 tabular-nums animate-count-pop">
                      {unreadCount}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </motion.section>

          {/* ── List ─────────────────────────────────────── */}
          <div className="space-y-3">
            {items.map((n, i) => (
              <motion.div
                key={n.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: i * 0.03 }}
                className="perspective-800"
              >
                <div
                  className={`card-3d relative flex flex-col gap-3 overflow-hidden rounded-2xl border bg-surface px-4 py-4 shadow-soft transition-colors sm:flex-row sm:items-start sm:justify-between sm:px-5 ${
                    !n.isRead
                      ? 'border-brand-200/80 bg-brand-50/40 rail-left-brand'
                      : 'border-border'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                          !n.isRead
                            ? 'bg-gradient-brand-emerald text-white shadow-glow'
                            : 'bg-ink-100 text-ink-500'
                        }`}
                      >
                        <Bell className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <h2 className="text-sm font-semibold tracking-tight text-ink-900">
                        {n.title}
                      </h2>
                      {!n.isRead && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-brand-100 px-2 py-0.5 text-[11px] font-bold text-brand-700">
                          <span
                            className="h-1.5 w-1.5 rounded-full bg-brand-500 animate-pulse-glow"
                            aria-hidden="true"
                          />
                          Unread
                        </span>
                      )}
                    </div>
                    <p className="mt-2 text-sm text-ink-600 text-pretty">{n.message}</p>
                    <p className="mt-2 inline-flex items-center gap-1 text-xs text-ink-400 tabular-nums">
                      <Clock3 className="h-3 w-3" aria-hidden="true" />
                      {formatDateTime(n.createdAt)}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-3">
                    {n.reportId && (
                      <Link
                        to={`/reports/${n.reportId}`}
                        onClick={() => {
                          if (!n.isRead) void markOne(n.id);
                        }}
                        className="group inline-flex min-h-[40px] items-center gap-1 text-xs font-semibold text-brand-700 transition-colors hover:text-brand-800"
                      >
                        Open Report
                        <ArrowRight
                          className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                          aria-hidden="true"
                        />
                      </Link>
                    )}
                    {!n.isRead && (
                      <button
                        type="button"
                        onClick={() => void markOne(n.id)}
                        className="btn btn-outline min-h-[40px] px-3 py-1.5 text-xs"
                      >
                        <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        Mark read
                      </button>
                    )}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </>
      )}
    </DashboardLayout>
  );
}