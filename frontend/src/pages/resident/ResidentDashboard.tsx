import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FilePlus2, ArrowRight, Bell, Sparkles, TrendingUp, Clock3, CheckCircle2 } from 'lucide-react';
import { motion } from 'motion/react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { EmptyState, ErrorBanner, StatCard, TableSkeleton } from '../../components/FeedbackStates';
import { OverdueFlag, PriorityBadge, StatusBadge } from '../../components/StatusBadge';
import { ResidentDashboardData, dashboardService } from '../../services/civicService';
import { extractApiError } from '../../services/api';
import { formatDate, formatRelativeTime } from '../../utils/format';

export function ResidentDashboard() {
  const [data, setData] = useState<ResidentDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await dashboardService.resident();
      setData(res);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load dashboard metrics.').message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const recentReports = Array.isArray(data?.recentReports) ? data.recentReports : [];
  const recentNotifications = Array.isArray(data?.recentNotifications) ? data.recentNotifications : [];

  // Status → rail color for report rows
  const railForStatus = (status: string) => {
    switch (status) {
      case 'OPEN': return 'rail-left-brand';
      case 'ASSIGNED': return 'rail-left-brand';
      case 'IN_PROGRESS': return 'rail-left-warn';
      case 'AWAITING_INFORMATION': return 'rail-left-warn';
      case 'RESOLVED': return 'rail-left-accent';
      case 'CLOSED': return 'rail-left-accent';
      default: return 'rail-left-brand';
    }
  };

  return (
    <DashboardLayout
      title="Resident Dashboard"
      breadcrumb="Resident Portal / Overview"
      primaryAction={
        <Link
          to="/resident/report-new"
          className="btn btn-primary min-h-[44px] px-3 py-2 text-xs sm:px-4 sm:text-sm whitespace-nowrap shrink-0"
        >
          <FilePlus2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="hidden sm:inline">Report Issue</span>
          <span className="sm:hidden">Report</span>
        </Link>
      }
    >
      {error && <ErrorBanner message={error} onRetry={() => void load()} />}

      {loading && !data ? (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="shimmer h-28 rounded-2xl" />
            ))}
          </div>
          <TableSkeleton rows={4} />
        </div>
      ) : data ? (
        <>
          {/* ── Colorful welcome hero ─────────────────────── */}
          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="relative overflow-hidden rounded-3xl border border-border p-5 sm:p-7"
          >
            <div aria-hidden="true" className="absolute inset-0 bg-mesh-cool" />
            <div aria-hidden="true" className="absolute inset-0 bg-grid opacity-30" />
            {/* Floating color blobs */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-brand-400/40 blur-3xl animate-drift-blob"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-20 -left-10 h-56 w-56 rounded-full bg-accent-400/40 blur-3xl animate-drift-blob"
              style={{ animationDelay: '3s' }}
            />

            <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/70 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-brand-700 backdrop-blur">
                  <Sparkles className="h-3 w-3" aria-hidden="true" />
                  Resident overview
                </span>
                <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-ink-900 text-balance sm:text-3xl">
                  Your neighborhood, tracked in real time
                </h2>
                <p className="mt-1.5 max-w-md text-sm text-ink-600 text-pretty">
                  A live snapshot of every report you've submitted and the municipal team's progress.
                </p>
              </div>

              {/* Mini 3D stat badge */}
              <div className="perspective-1200 shrink-0">
                <div className="card-3d flex items-center gap-3 rounded-2xl border border-white/60 bg-white/80 px-4 py-3 shadow-lift backdrop-blur">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-brand-emerald text-white shadow-glow">
                    <TrendingUp className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">
                      Total tracked
                    </p>
                    <p className="font-display text-2xl font-bold leading-none text-ink-900 tabular-nums animate-count-pop">
                      {data.totalReports}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </motion.section>

          {/* ── KPI cards ──────────────────────────────────── */}
          <section aria-label="Report statistics" className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {[
              { label: 'Total Reports', value: data.totalReports, hint: 'All submitted' },
            ].map((s) => (
              <div key={s.label} className="perspective-800">
                <div className="card-3d">
                  <StatCard label={s.label} value={s.value} hint={s.hint} />
                </div>
              </div>
            ))}
            <div className="perspective-800">
              <div className="card-3d">
                <StatCard
                  label="Open & Assigned"
                  value={data.openReports}
                  tone="accent"
                  hint={
                    data.awaitingInfoReports > 0
                      ? `${data.awaitingInfoReports} awaiting reply`
                      : 'Queued or assigned'
                  }
                />
              </div>
            </div>
            <div className="perspective-800">
              <div className="card-3d">
                <StatCard
                  label="In Progress"
                  value={data.inProgressReports}
                  tone="warning"
                  hint="Active field work"
                />
              </div>
            </div>
            <div className="perspective-800">
              <div className="card-3d">
                <StatCard
                  label="Resolved"
                  value={data.resolvedReports}
                  tone="success"
                  hint="Completed & closed"
                />
              </div>
            </div>
          </section>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* ── Recent Reports ─────────────────────────── */}
            <section className="lg:col-span-8 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-semibold tracking-tight text-ink-900">
                  Recent Reports
                </h2>
                <Link
                  to="/resident/reports"
                  className="group inline-flex items-center gap-1 text-xs font-semibold text-brand-700 transition-colors hover:text-brand-800"
                >
                  <span>View all</span>
                  <ArrowRight
                    className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </Link>
              </div>

              {recentReports.length === 0 ? (
                <EmptyState
                  title="No reports submitted yet"
                  description="Submit your first community infrastructure issue to track its resolution."
                  action={
                    <Link
                      to="/resident/report-new"
                      className="btn btn-primary min-h-[44px] px-4 py-2 text-sm"
                    >
                      <FilePlus2 className="h-4 w-4" aria-hidden="true" />
                      Report an Issue
                    </Link>
                  }
                />
              ) : (
                <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-soft">
                  <div className="divide-y divide-border/70">
                    {recentReports.map((rep, i) => (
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
                              <span>{rep.categoryName}</span>
                              <span className="inline-flex items-center gap-1 text-ink-400">
                                <Clock3 className="h-3 w-3" aria-hidden="true" />
                                <span className="tabular-nums">{formatDate(rep.createdAt)}</span>
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                              <StatusBadge status={rep.status} />
                              <PriorityBadge priority={rep.priority} />
                              {rep.overdue && <OverdueFlag />}
                            </div>
                          </div>
                          <p className="mt-1.5 font-semibold text-ink-900 transition-colors group-hover:text-brand-700">
                            {rep.title}
                          </p>
                          <p className="mt-0.5 text-xs text-ink-500">{rep.location}</p>
                        </Link>
                      </motion.div>
                    ))}
                  </div>
                </div>
              )}
            </section>

            {/* ── Recent Notifications ───────────────────── */}
            <section className="lg:col-span-4 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-semibold tracking-tight text-ink-900">
                  Recent Notifications
                </h2>
                <Link
                  to="/notifications"
                  className="text-xs font-semibold text-brand-700 transition-colors hover:text-brand-800"
                >
                  All alerts
                </Link>
              </div>

              <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-soft">
                {recentNotifications.length === 0 ? (
                  <div className="relative px-5 py-10 text-center text-sm text-ink-500">
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-mesh-sunset opacity-60"
                    />
                    <div className="relative">
                      <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-danger-500 shadow-soft animate-float-y">
                        <Bell className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <p className="mt-3 font-medium text-ink-700">No notifications yet.</p>
                      <p className="mt-1 text-xs text-ink-400">
                        Alerts about your reports will appear here.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="divide-y divide-border/70">
                    {recentNotifications.map((n, i) => (
                      <motion.div
                        key={n.id}
                        initial={{ opacity: 0, x: -6 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.3, delay: i * 0.05 }}
                      >
                        <Link
                          to={n.reportId ? `/reports/${n.reportId}` : '/notifications'}
                          className={`group relative block px-4 py-3.5 transition-colors hover:bg-ink-50 ${
                            !n.isRead ? 'bg-brand-50/50 rail-left-brand' : ''
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="flex items-center gap-1.5 text-xs font-semibold text-ink-900">
                              {!n.isRead && (
                                <span
                                  className="h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500 animate-pulse-glow"
                                  aria-hidden="true"
                                />
                              )}
                              {n.title}
                            </p>
                            <span className="shrink-0 whitespace-nowrap text-[11px] text-ink-400 tabular-nums">
                              {formatRelativeTime(n.createdAt)}
                            </span>
                          </div>
                          <p className="mt-1 line-clamp-2 text-xs text-ink-500">{n.message}</p>
                        </Link>
                      </motion.div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          </div>

          {/* ── Quick action tiles (colorful 3D) ─────────── */}
          <section className="grid gap-4 sm:grid-cols-3">
            <Link to="/resident/report-new" className="perspective-1200 group">
              <div className="card-3d-deep relative overflow-hidden rounded-2xl border border-border p-5 shadow-soft">
                <div aria-hidden="true" className="absolute inset-0 bg-mesh-cool" />
                <div className="relative">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-brand-emerald text-white shadow-glow">
                    <FilePlus2 className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 font-display text-base font-semibold tracking-tight text-ink-900">
                    Report an issue
                  </h3>
                  <p className="mt-1 text-xs text-ink-500 text-pretty">
                    Submit photos and details in under two minutes.
                  </p>
                  <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-brand-700">
                    Start now
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                  </span>
                </div>
              </div>
            </Link>

            <Link to="/resident/reports" className="perspective-1200 group">
              <div className="card-3d-deep relative overflow-hidden rounded-2xl border border-border p-5 shadow-soft">
                <div aria-hidden="true" className="absolute inset-0 bg-mesh-emerald" />
                <div className="relative">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-brand-emerald text-white shadow-glow">
                    <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 font-display text-base font-semibold tracking-tight text-ink-900">
                    My reports
                  </h3>
                  <p className="mt-1 text-xs text-ink-500 text-pretty">
                    Browse and filter every report you've submitted.
                  </p>
                  <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-accent-700">
                    Open list
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                  </span>
                </div>
              </div>
            </Link>

            <Link to="/resident/track" className="perspective-1200 group">
              <div className="card-3d-deep relative overflow-hidden rounded-2xl border border-border p-5 shadow-soft">
                <div aria-hidden="true" className="absolute inset-0 bg-mesh-royal" />
                <div className="relative">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-royal text-white shadow-glow">
                    <Sparkles className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 font-display text-base font-semibold tracking-tight text-ink-900">
                    Track progress
                  </h3>
                  <p className="mt-1 text-xs text-ink-500 text-pretty">
                    Look up a report by reference number.
                  </p>
                  <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-indigo-700">
                    Track now
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                  </span>
                </div>
              </div>
            </Link>
          </section>
        </>
      ) : null}
    </DashboardLayout>
  );
}