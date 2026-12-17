import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Bell, CheckCheck, Inbox, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { NotificationDTO } from '../shared/civicDomain';
import { notificationService } from '../services/civicService';
import { formatRelativeTime } from '../utils/format';

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationDTO[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  const loadNotifications = useCallback(async () => {
    try {
      setLoading(true);
      const data = await notificationService.list();
      setNotifications(data.notifications);
      setUnreadCount(data.unreadCount);
    } catch {
      // Silent fail on background header check
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadNotifications();
  }, [loadNotifications]);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  const handleMarkRead = async (notif: NotificationDTO) => {
    try {
      if (!notif.isRead) {
        await notificationService.markRead(notif.id);
        setNotifications((prev) =>
          prev.map((n) => (n.id === notif.id ? { ...n, isRead: true } : n))
        );
        setUnreadCount((c) => Math.max(0, c - 1));
      }
    } catch {
      // Proceed to navigation even if mark-read fails transiently
    }
    setOpen(false);
    if (notif.reportId) {
      navigate(`/reports/${notif.reportId}`);
    }
  };

  const handleMarkAll = async () => {
    try {
      await notificationService.markAllRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch {
      // Ignore transient failure in header dropdown
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => {
          const next = !open;
          setOpen(next);
          if (next) void loadNotifications();
        }}
        aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
        aria-expanded={open}
        className={`relative inline-flex h-11 w-11 items-center justify-center rounded-xl border transition-all duration-200 active:scale-95 ${
          open
            ? 'border-brand-300 bg-brand-50 text-brand-700 shadow-soft'
            : 'border-border bg-surface text-ink-500 hover:-translate-y-0.5 hover:border-brand-200 hover:bg-brand-50/50 hover:text-brand-600 hover:shadow-soft'
        }`}
      >
        <Bell
          className={`h-4 w-4 transition-transform duration-300 ${open ? 'rotate-12' : 'group-hover:rotate-6'}`}
          aria-hidden="true"
        />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-gradient-to-br from-danger-500 to-danger-600 px-1 text-[10px] font-bold text-white shadow-[0_2px_6px_rgba(226,58,77,0.5)] tabular-nums">
            <span
              aria-hidden="true"
              className="absolute inset-0 rounded-full bg-danger-500 opacity-60 animate-ping"
              style={{ animationDuration: '1.8s' }}
            />
            <span className="relative">{unreadCount > 9 ? '9+' : unreadCount}</span>
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            key="notif-panel"
            initial={{ opacity: 0, y: -8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.97 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="absolute right-0 z-40 mt-2 w-[calc(100vw-2rem)] max-w-sm origin-top-right overflow-hidden rounded-2xl border border-border bg-surface shadow-lift sm:w-96"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-2 border-b border-border bg-gradient-to-b from-ink-50/60 to-surface px-4 py-3">
              <div className="flex items-center gap-2">
                <span className="font-display text-sm font-semibold tracking-tight text-ink-900">
                  Notifications
                </span>
                {unreadCount > 0 && (
                  <span className="rounded-full bg-brand-100 px-1.5 py-0.5 text-[10px] font-bold text-brand-700 tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={() => void handleMarkAll()}
                    className="inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2 text-xs font-semibold text-brand-700 transition-colors hover:bg-brand-50 hover:text-brand-800 whitespace-nowrap"
                  >
                    <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Mark all read</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    navigate('/notifications');
                  }}
                  className="min-h-[36px] rounded-lg px-2 text-xs font-semibold text-ink-500 transition-colors hover:bg-ink-100 hover:text-ink-900 whitespace-nowrap"
                >
                  View all
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="max-h-80 overflow-y-auto">
              {loading && notifications.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-2 px-4 py-8 text-center">
                  <Loader2 className="h-5 w-5 animate-spin text-brand-500" aria-hidden="true" />
                  <p className="text-xs text-ink-500">Loading updates...</p>
                </div>
              ) : notifications.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-2 px-4 py-10 text-center">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-dashed border-ink-200 bg-ink-50 text-ink-400">
                    <Inbox className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <p className="text-xs font-medium text-ink-500">
                    You have no notifications yet.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-border/70">
                  {notifications.slice(0, 6).map((n, i) => (
                    <motion.button
                      key={n.id}
                      type="button"
                      onClick={() => void handleMarkRead(n)}
                      initial={{ opacity: 0, x: -6 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.2, delay: i * 0.03 }}
                      className={`group relative w-full px-4 py-3 text-left transition-colors hover:bg-ink-50 ${
                        !n.isRead ? 'bg-brand-50/40' : 'bg-surface'
                      }`}
                    >
                      {!n.isRead && (
                        <span
                          aria-hidden="true"
                          className="absolute inset-y-2 left-0 w-[3px] rounded-r-full bg-brand-500"
                        />
                      )}
                      <div className="flex items-start justify-between gap-2">
                        <p className="flex items-center gap-1.5 text-xs font-semibold text-ink-900">
                          {!n.isRead && (
                            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" aria-hidden="true" />
                          )}
                          {n.title}
                        </p>
                        <span className="shrink-0 whitespace-nowrap text-[11px] text-ink-400 tabular-nums">
                          {formatRelativeTime(n.createdAt)}
                        </span>
                      </div>
                      <p className="mt-1 line-clamp-2 text-xs text-ink-500">{n.message}</p>
                    </motion.button>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}