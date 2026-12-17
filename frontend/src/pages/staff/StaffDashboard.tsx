import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  UserCheck,
  Sparkles,
  Flame,
  Activity,
  Clock3,
  MapPin,
} from 'lucide-react';
import { motion } from 'motion/react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { EmptyState, ErrorBanner, StatCard, TableSkeleton } from '../../components/FeedbackStates';
import { OverdueFlag, PriorityBadge, StatusBadge } from '../../components/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { filterReportsAssignedToStaff } from '../../shared/civicDomain';
import { StaffDashboardData, dashboardService } from '../../services/civicService';
import { extractApiError } from '../../services/api';
import { formatDate, formatRelativeTime } from '../../utils/format';

export function StaffDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState<StaffDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await dashboardService.staff();
      setData(res);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load staff dashboard.').message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const rawAssigned = Array.isArray(data?.assignedToMeReports) ? data.assignedToMeReports : [];
  const assignedToMeReports = user?.id
    ? filterReportsAssignedToStaff(rawAssigned, user.id)
    : rawAssigned;
  const priorityQueue = Array.isArray(data?.priorityQueue) ? data.priorityQueue : [];
  const recentActivities = Array.isArray(data?.recentActivities) ? data.recentActivities : [];

  const railForStatus = (s: string) => {
    switch (s) {
      case 'OPEN':
      case 'ASSIGNED':
        return 'rail-left-brand';
      case 'IN_PROGRESS':
      case 'AWAITING_INFORMATION':
        return 'rail-left-warn';
      case 'RESOLVED':
      case 'CLOSED':
        return 'rail-left-accent';
      default:
        return 'rail-left-brand';
    }
  };

  return (
    <DashboardLayout
      title="Staff Operations"
      breadcrumb="Staff Workspace / Overview"
      primaryAction={
        <Link
          to="/staff/assigned"
          className="btn btn-primary min-h-[44px] px-3 py-2 text-xs whitespace-nowrap shrink-0 sm:px-4 sm:text-sm"
        >
          <UserCheck className="h-4 w-4 sm:hidden" aria-hidden="true" />
          <span className="hidden sm:inline">Assigned to Me</span>
          <span className="sm:hidden">Assigned</span>
        </Link>
      }
    >
      {error && <ErrorBanner message={error} onRetry={() => void load()} />}

      {loading && !data ? (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="shimmer h-28 rounded-2xl" />
            ))}
          </div>
          <TableSkeleton rows={4} />
        </div>
      ) : data ? (
        <>
          {/* ── Colorful staff hero ──────────────────────── */}
          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="relative overflow-hidden rounded-3xl border border-border p-5 sm:p-7"
          >
            <div aria-hidden="true" className="absolute inset-0 bg-mesh-warm" />
            <div aria-hidden="true" className="absolute inset-0 bg-grid opacity-30" />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-warn-400/40 blur-3xl animate-drift-blob"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-20 -left-12 h-56 w-56 rounded-full bg-accent-400/40 blur-3xl animate-drift-blob"
              style={{ animationDelay: '3s' }}
            />

            <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/80 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-warn-700 backdrop-blur">
                  <Sparkles className="h-3 w-3" aria-hidden="true" />
                  Staff operations
                </span>
                <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-ink-900 text-balance sm:text-3xl">
                  Field work, triage, and resolution — at a glance
                </h2>
                <p className="mt-1.5 max-w-md text-sm text-ink-600 text-pretty">
                  Everything assigned to you, urgent queue items, and the latest activity across reports.
                </p>
              </div>

              <div className="perspective-1200 shrink-0">
                <div className="card-3d flex items-center gap-3 rounded-2xl border border-white/70 bg-white/85 px-4 py-3 shadow-lift backdrop-blur">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-sunset text-white shadow-glow">
                    <Flame className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">
                      Overdue
                    </p>
                    <p className="font-display text-2xl font-bold leading-none text-ink-900 tabular-nums animate-count-pop">
                      {data.overdueReports}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </motion.section>

          {/* ── KPI cards ─────────────────────────────────── */}
          <section
            aria-label="Operational metrics"
            className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-6"
          >
            {[
              { label: 'Assigned to Me', value: assignedToMeReports.length, tone: 'accent' as const },
              { label: 'Total Reports', value: data.totalReports },
              { label: 'Open', value: data.openReports },
              { label: 'In Progress', value: data.inProgressReports, tone: 'warning' as const },
              { label: 'Resolved', value: data.resolvedReports, tone: 'success' as const },
              { label: 'Overdue', value: data.overdueReports, tone: 'danger' as const },
            ].map((s, i) => (
              <div key={s.label} className="perspective-800">
                <motion.div
                  className="card-3d"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, delay: i * 0.04 }}
                >
                  <StatCard label={s.label} value={s.value} tone={s.tone} />
                </motion.div>
              </div>
            ))}
          </section>

          {/* ── Assigned to me ───────────────────────────── */}
          <section aria-label="Assigned to Me" className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                  <UserCheck className="h-4 w-4" aria-hidden="true" />
                </span>
                <h2 className="font-display text-base font-semibold tracking-tight text-ink-900">
                  Assigned to Me
                </h2>
                <span className="rounded-full bg-brand-100 px-2 py-0.5 text-xs font-bold text-brand-700 tabular-nums">
                  {assignedToMeReports.length}
                </span>
              </div>
              <Link
                to="/staff/assigned"
                className="group inline-flex items-center gap-1 text-xs font-semibold text-brand-700 transition-colors hover:text-brand-800"
              >
                <span>View full assigned queue</span>
                <ArrowRight
                  className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </Link>
            </div>

            {assignedToMeReports.length === 0 ? (
              <EmptyState
                title="No complaints assigned to you yet"
                description="Complaints assigned to your account by an administrator will appear here immediately."
              />
            ) : (
              <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-soft">
                <div className="divide-y divide-border/70">
                  {assignedToMeReports.slice(0, 6).map((rep, i) => (
                    <motion.div
                      key={rep.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3, delay: i * 0.04 }}
                    >
                      <Link
                        to={`/reports/${rep.id}`}
                        className={`group relative block px-4 py-4 transition-colors hover:bg-ink-50 sm:px-5 ${railForStatus(rep.status)}`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-ink-500">
                            <span className="rounded-md bg-ink-900 px-2 py-0.5 font-mono font-semibold text-white">
                              {rep.referenceNumber}
                            </span>
                            <span className="rounded-md bg-ink-100 px-2 py-0.5 font-medium text-ink-700">
                              {rep.categoryName}
                            </span>
                            <span className="inline-flex items-center gap-1 text-ink-400">
                              <Clock3 className="h-3 w-3" aria-hidden="true" />
                              Due {formatDate(rep.dueDate)}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <StatusBadge status={rep.status} />
                            <PriorityBadge priority={rep.priority} />
                            {rep.overdue && <OverdueFlag />}
                          </div>
                        </div>
                        <p className="mt-1.5 font-semibold text-ink-900 transition-colors group-hover:text-brand-700">
                          {rep.title}
                        </p>
                        <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-ink-500">
                          <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                          {rep.location} · Reporter: {rep.residentName || 'Resident'}
                        </p>
                      </Link>
                    </motion.div>
                  ))}
                </div>
              </div>
            )}
          </section>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* ── Urgent & Overdue queue ─────────────────── */}
            <section className="lg:col-span-7 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-warn-50 text-warn-600">
                    <Flame className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <h2 className="font-display text-base font-semibold tracking-tight text-ink-900">
                    Urgent &amp; Overdue Queue
                  </h2>
                </div>
                <Link
                  to="/staff/reports"
                  className="group inline-flex items-center gap-1 text-xs font-semibold text-brand-700 transition-colors hover:text-brand-800"
                >
                  <span>Full queue</span>
                  <ArrowRight
                    className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </Link>
              </div>

              {priorityQueue.length === 0 ? (
                <EmptyState
                  title="No overdue or urgent reports"
                  description="All active issues are currently within SLA target dates."
                />
              ) : (
                <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-soft">
                  <div className="divide-y divide-border/70">
                    {priorityQueue.map((rep, i) => (
                      <motion.div
                        key={rep.id}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.3, delay: i * 0.04 }}
                      >
                        <Link
                          to={`/reports/${rep.id}`}
                          className={`group relative block px-4 py-4 transition-colors hover:bg-ink-50 sm:px-5 ${railForStatus(rep.status)}`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2 text-xs text-ink-500">
                              <span className="rounded-md bg-ink-900 px-2 py-0.5 font-mono font-semibold text-white">
                                {rep.referenceNumber}
                              </span>
                              <span className="rounded-md bg-ink-100 px-2 py-0.5 font-medium text-ink-700">
                                {rep.categoryName}
                              </span>
                              <span className="inline-flex items-center gap-1 text-ink-400">
                                <Clock3 className="h-3 w-3" aria-hidden="true" />
                                Due {formatDate(rep.dueDate)}
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <StatusBadge status={rep.status} />
                              <PriorityBadge priority={rep.priority} />
                              {rep.overdue && <OverdueFlag />}
                            </div>
                          </div>
                          <p className="mt-1.5 font-semibold text-ink-900 transition-colors group-hover:text-brand-700">
                            {rep.title}
                          </p>
                          <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-ink-500">
                            <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                            {rep.location} · Owner: {rep.assignedStaffName || 'Unassigned'}
                          </p>
                        </Link>
                      </motion.div>
                    ))}
                  </div>
                </div>
              )}
            </section>

            {/* ── Recent activities ─────────────────────── */}
            <section className="lg:col-span-5 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent-50 text-accent-600">
                    <Activity className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <h2 className="font-display text-base font-semibold tracking-tight text-ink-900">
                    Recent Activities
                  </h2>
                </div>
                <Link
                  to="/staff/activity"
                  className="text-xs font-semibold text-brand-700 transition-colors hover:text-brand-800"
                >
                  Full log
                </Link>
              </div>

              {recentActivities.length === 0 ? (
                <EmptyState
                  title="No recent activity"
                  description="Actions performed on citizen reports will appear here."
                />
              ) : (
                <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-soft">
                  <div className="divide-y divide-border/70">
                    {recentActivities.map((act, i) => (
                      <motion.div
                        key={act.id}
                        initial={{ opacity: 0, x: -6 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.3, delay: i * 0.05 }}
                      >
                        <Link
                          to={`/reports/${act.reportId}`}
                          className="group flex items-start gap-2.5 px-4 py-3.5 text-xs transition-colors hover:bg-ink-50"
                        >
                          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent-100 text-accent-700">
                            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="font-semibold text-ink-900 transition-colors group-hover:text-brand-700">
                              {act.description}
                            </p>
                            <p className="mt-0.5 text-ink-500">
                              <span className="rounded bg-ink-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-ink-700">
                                {act.reportReference}
                              </span>{' '}
                              · {act.performedByName} · {formatRelativeTime(act.createdAt)}
                            </p>
                          </div>
                        </Link>
                      </motion.div>
                    ))}
                  </div>
                </div>
              )}
            </section>
          </div>
        </>
      ) : null}
    </DashboardLayout>
  );
}