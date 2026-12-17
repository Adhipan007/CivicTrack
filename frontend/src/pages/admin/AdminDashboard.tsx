import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  UserPlus,
  Shield,
  Users,
  FolderKanban,
  BarChart3,
  Activity,
  Sparkles,
  Clock3,
  ArrowRight,
} from 'lucide-react';
import { motion } from 'motion/react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { EmptyState, ErrorBanner, StatCard, TableSkeleton } from '../../components/FeedbackStates';
import { PriorityBadge, StatusBadge } from '../../components/StatusBadge';
import { ReportDTO, UserDTO } from '../../shared/civicDomain';
import {
  AdminDashboardData,
  dashboardService,
  reportService,
  userService,
} from '../../services/civicService';
import { extractApiError } from '../../services/api';
import { formatDate, formatRelativeTime } from '../../utils/format';

export function AdminDashboard() {
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [reports, setReports] = useState<ReportDTO[]>([]);
  const [staffList, setStaffList] = useState<UserDTO[]>([]);
  const [draftAssignees, setDraftAssignees] = useState<Record<string, string>>({});
  const [showUnassignedOnly, setShowUnassignedOnly] = useState(false);
  const [assignBusyId, setAssignBusyId] = useState<string | null>(null);
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [statsRes, reportsRes, staffRes] = await Promise.all([
        dashboardService.admin(),
        reportService.listAll({ size: 20, sortBy: 'createdAt', sortDir: 'desc' }),
        userService.list({ role: 'STAFF', status: 'ACTIVE', size: 50 }),
      ]);
      setData(statsRes);
      setReports(reportsRes.content);
      setStaffList(staffRes.content);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load admin statistics.').message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleAssignReport = async (rep: ReportDTO) => {
    const targetStaffId = draftAssignees[rep.id] ?? rep.assignedStaffId ?? '';
    if (!targetStaffId) return;
    setAssignBusyId(rep.id);
    setError(null);
    setBannerMsg(null);
    try {
      const updated = await reportService.assign(rep.id, targetStaffId);
      setBannerMsg(
        `Assigned ${updated.referenceNumber} to ${updated.assignedStaffName || 'staff member'}.`
      );
      await load();
    } catch (err) {
      setError(extractApiError(err, 'Failed to assign report to staff.').message);
    } finally {
      setAssignBusyId(null);
    }
  };

  const categoryStats = Array.isArray(data?.categoryStats) ? data.categoryStats : [];
  const statusBreakdown = Array.isArray(data?.statusBreakdown) ? data.statusBreakdown : [];
  const priorityBreakdown = Array.isArray(data?.priorityBreakdown) ? data.priorityBreakdown : [];
  const recentActivities = Array.isArray(data?.recentActivities) ? data.recentActivities : [];

  const assignableReports = showUnassignedOnly
    ? reports.filter((r) => !r.assignedStaffId)
    : reports;

  return (
    <DashboardLayout
      title="Administration"
      breadcrumb="Admin Console / Operational Overview"
      primaryAction={
        <Link
          to="/admin/staff"
          className="btn btn-primary min-h-[44px] px-3 py-2 text-xs whitespace-nowrap shrink-0 sm:px-4 sm:text-sm"
        >
          <Shield className="h-4 w-4 sm:hidden" aria-hidden="true" />
          <span className="hidden sm:inline">Manage Staff</span>
          <span className="sm:hidden">Staff</span>
        </Link>
      }
    >
      {bannerMsg && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-accent-200/80 bg-accent-50 px-4 py-3 text-sm text-accent-800 animate-fade-up"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-accent-600" aria-hidden="true" />
          <span className="font-medium">{bannerMsg}</span>
        </div>
      )}

      {error && <ErrorBanner message={error} onRetry={() => void load()} />}

      {loading && !data ? (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="shimmer h-28 rounded-2xl" />
            ))}
          </div>
          <TableSkeleton rows={5} />
        </div>
      ) : data ? (
        <>
          {/* ── Royal admin hero ─────────────────────────── */}
          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="relative overflow-hidden rounded-3xl border border-border p-5 sm:p-7"
          >
            <div aria-hidden="true" className="absolute inset-0 bg-mesh-royal" />
            <div aria-hidden="true" className="absolute inset-0 bg-grid opacity-30" />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-indigo-400/40 blur-3xl animate-drift-blob"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-20 -left-12 h-56 w-56 rounded-full bg-brand-400/40 blur-3xl animate-drift-blob"
              style={{ animationDelay: '3s' }}
            />

            <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/80 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-indigo-700 backdrop-blur">
                  <Sparkles className="h-3 w-3" aria-hidden="true" />
                  Admin console
                </span>
                <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-ink-900 text-balance sm:text-3xl">
                  Platform health, workload, and citizen operations
                </h2>
                <p className="mt-1.5 max-w-md text-sm text-ink-600 text-pretty">
                  Assign incoming complaints, track SLA performance, and audit every action from
                  one console.
                </p>
              </div>

              <div className="perspective-1200 shrink-0">
                <div className="card-3d flex items-center gap-3 rounded-2xl border border-white/70 bg-white/85 px-4 py-3 shadow-lift backdrop-blur">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-royal text-white shadow-glow">
                    <Users className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">
                      Total users
                    </p>
                    <p className="font-display text-2xl font-bold leading-none text-ink-900 tabular-nums animate-count-pop">
                      {data.totalUsers}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </motion.section>

          {/* ── KPI cards ────────────────────────────────── */}
          <section
            aria-label="Platform statistics"
            className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4"
          >
            <div className="perspective-800">
              <div className="card-3d">
                <StatCard
                  label="Total Users"
                  value={data.totalUsers}
                  hint={`${data.totalResidents} residents · ${data.totalStaff} staff`}
                />
              </div>
            </div>
            <div className="perspective-800">
              <div className="card-3d">
                <StatCard label="Total Reports" value={data.totalReports} />
              </div>
            </div>
            <div className="perspective-800">
              <div className="card-3d">
                <StatCard
                  label="Open Reports"
                  value={data.openReports}
                  tone="accent"
                  hint={`${data.inProgressReports} in progress`}
                />
              </div>
            </div>
            <div className="perspective-800">
              <div className="card-3d">
                <StatCard
                  label="Resolved / Overdue"
                  value={`${data.resolvedReports} / ${data.overdueReports}`}
                  tone={data.overdueReports > 0 ? 'danger' : 'success'}
                  hint="Resolved vs overdue"
                />
              </div>
            </div>
          </section>

          {/* ── Assign Work ──────────────────────────────── */}
          <section
            aria-label="Assign Work"
            className="overflow-hidden rounded-2xl border border-border bg-surface shadow-card"
          >
            <div className="relative flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3.5 sm:px-5 sm:py-4">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-royal text-white shadow-soft">
                  <UserPlus className="h-4 w-4" aria-hidden="true" />
                </span>
                <h2 className="font-display text-base font-semibold tracking-tight text-ink-900">
                  Assign Work to Staff
                </h2>
              </div>
              <div className="flex items-center gap-3">
                <label className="inline-flex min-h-[36px] cursor-pointer items-center gap-2 rounded-lg border border-border bg-surface px-2.5 text-xs font-semibold text-ink-700 transition-colors hover:border-indigo-300 hover:bg-indigo-50">
                  <input
                    type="checkbox"
                    checked={showUnassignedOnly}
                    onChange={(e) => setShowUnassignedOnly(e.target.checked)}
                    className="h-4 w-4 rounded border-ink-300 accent-indigo-600"
                  />
                  <span>Unassigned only</span>
                </label>
                <Link
                  to="/admin/reports"
                  className="group inline-flex items-center gap-1 text-xs font-semibold text-brand-700 transition-colors hover:text-brand-800 whitespace-nowrap"
                >
                  All reports
                  <ArrowRight
                    className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </Link>
              </div>
            </div>

            {assignableReports.length === 0 ? (
              <div className="p-5">
                <EmptyState
                  title={
                    showUnassignedOnly ? 'All incoming reports are assigned' : 'No reports available'
                  }
                  description={
                    showUnassignedOnly
                      ? 'Uncheck "Unassigned only" to reassign existing complaints to another staff member.'
                      : 'Submitted citizen reports will appear here for staff assignment.'
                  }
                />
              </div>
            ) : (
              <div className="divide-y divide-border/70">
                {assignableReports.slice(0, 8).map((rep, i) => {
                  const selectedStaffId = draftAssignees[rep.id] ?? rep.assignedStaffId ?? '';
                  const busy = assignBusyId === rep.id;
                  return (
                    <motion.div
                      key={rep.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3, delay: i * 0.04 }}
                      className="flex flex-col gap-3 px-4 py-3.5 transition-colors hover:bg-ink-50 sm:px-5 lg:flex-row lg:items-center lg:justify-between"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-ink-500">
                          <Link
                            to={`/reports/${rep.id}`}
                            className="rounded-md bg-ink-900 px-2 py-0.5 font-mono text-[11px] font-semibold text-white transition-transform hover:-translate-y-0.5"
                          >
                            {rep.referenceNumber}
                          </Link>
                          <span className="rounded-md bg-ink-100 px-2 py-0.5 font-medium text-ink-700">
                            {rep.categoryName}
                          </span>
                          <span className="inline-flex items-center gap-1 tabular-nums">
                            <Clock3 className="h-3 w-3" aria-hidden="true" />
                            Due {formatDate(rep.dueDate)}
                          </span>
                          <StatusBadge status={rep.status} />
                          <PriorityBadge priority={rep.priority} />
                        </div>
                        <p className="truncate text-sm font-semibold text-ink-900">{rep.title}</p>
                        <p className="text-xs text-ink-500">
                          {rep.location} · Current owner:{' '}
                          <strong className="font-semibold text-ink-700">
                            {rep.assignedStaffName || 'Unassigned'}
                          </strong>
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <select
                          aria-label={`Select staff for ${rep.referenceNumber}`}
                          value={selectedStaffId}
                          onChange={(e) =>
                            setDraftAssignees((prev) => ({ ...prev, [rep.id]: e.target.value }))
                          }
                          className="input min-h-[44px] flex-1 py-2 text-xs sm:w-52"
                        >
                          <option value="">Select staff member...</option>
                          {staffList.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.fullName}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          disabled={busy || !selectedStaffId}
                          onClick={() => void handleAssignReport(rep)}
                          className="btn btn-primary min-h-[44px] px-4 py-2 text-xs whitespace-nowrap"
                        >
                          {busy ? 'Assigning...' : 'Assign'}
                        </button>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </section>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* ── Category Statistics ───────────────────── */}
            <section className="overflow-hidden rounded-2xl border border-border bg-surface shadow-card lg:col-span-7">
              <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3.5 sm:px-5 sm:py-4">
                <div className="flex items-center gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                    <FolderKanban className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <h2 className="font-display text-base font-semibold tracking-tight text-ink-900">
                    Category Statistics
                  </h2>
                </div>
                <Link
                  to="/admin/categories"
                  className="text-xs font-semibold text-brand-700 transition-colors hover:text-brand-800 whitespace-nowrap"
                >
                  Manage categories
                </Link>
              </div>
              {categoryStats.length === 0 ? (
                <div className="px-5 py-8 text-center text-sm text-ink-500">
                  No categories configured yet.
                </div>
              ) : (
                <>
                  {/* Mobile cards */}
                  <div className="divide-y divide-border/70 sm:hidden">
                    {categoryStats.map((c) => (
                      <div key={c.categoryId} className="space-y-2 px-4 py-3.5">
                        <p className="text-sm font-semibold text-ink-900">{c.categoryName}</p>
                        <div className="grid grid-cols-3 gap-2 text-xs">
                          <div className="rounded-xl border border-border bg-ink-50 px-2.5 py-1.5">
                            <span className="block text-[11px] text-ink-500">Total</span>
                            <span className="font-bold text-ink-900 tabular-nums">{c.total}</span>
                          </div>
                          <div className="rounded-xl border border-warn-200/80 bg-warn-50 px-2.5 py-1.5">
                            <span className="block text-[11px] text-warn-700">Open</span>
                            <span className="font-bold text-warn-700 tabular-nums">{c.open}</span>
                          </div>
                          <div className="rounded-xl border border-accent-200/80 bg-accent-50 px-2.5 py-1.5">
                            <span className="block text-[11px] text-accent-700">Resolved</span>
                            <span className="font-bold text-accent-700 tabular-nums">
                              {c.resolved}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Desktop table */}
                  <div className="hidden overflow-x-auto sm:block">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-border bg-gradient-to-r from-indigo-50 via-surface to-brand-50 text-xs font-semibold uppercase tracking-wider text-ink-500">
                        <tr>
                          <th className="px-5 py-2.5">Category</th>
                          <th className="px-5 py-2.5 text-right">Total</th>
                          <th className="px-5 py-2.5 text-right">Unresolved</th>
                          <th className="px-5 py-2.5 text-right">Resolved</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/70">
                        {categoryStats.map((c) => (
                          <tr key={c.categoryId} className="transition-colors hover:bg-ink-50">
                            <td className="px-5 py-3 font-semibold text-ink-900">
                              {c.categoryName}
                            </td>
                            <td className="px-5 py-3 text-right text-ink-700 tabular-nums">
                              {c.total}
                            </td>
                            <td className="px-5 py-3 text-right font-semibold text-warn-700 tabular-nums">
                              {c.open}
                            </td>
                            <td className="px-5 py-3 text-right font-semibold text-accent-700 tabular-nums">
                              {c.resolved}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </section>

            {/* ── Status & Priority breakdown ───────────── */}
            <section className="space-y-5 rounded-2xl border border-border bg-surface p-4 shadow-card sm:p-5 lg:col-span-5">
              <div>
                <div className="flex items-center gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                    <BarChart3 className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <h2 className="font-display text-base font-semibold tracking-tight text-ink-900">
                    Report Status Breakdown
                  </h2>
                </div>
                {statusBreakdown.length === 0 ? (
                  <p className="mt-3 text-xs text-ink-500">No status breakdown data available.</p>
                ) : (
                  <div className="mt-4 space-y-3">
                    {statusBreakdown.map((item) => {
                      const pct =
                        data.totalReports > 0
                          ? Math.round((item.count / data.totalReports) * 100)
                          : 0;
                      return (
                        <div key={item.status} className="space-y-1.5">
                          <div className="flex justify-between text-xs">
                            <span className="font-semibold text-ink-700">{item.label}</span>
                            <span className="tabular-nums text-ink-500">
                              {item.count} ({pct}%)
                            </span>
                          </div>
                          <div className="h-2 w-full overflow-hidden rounded-full bg-ink-100">
                            <motion.div
                              className="h-full rounded-full bg-gradient-to-r from-brand-500 to-accent-500"
                              initial={{ width: 0 }}
                              animate={{ width: `${pct}%` }}
                              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="border-t border-border pt-4">
                <h3 className="font-display text-sm font-semibold tracking-tight text-ink-900">
                  Priority Distribution
                </h3>
                {priorityBreakdown.length === 0 ? (
                  <p className="mt-3 text-xs text-ink-500">No priority data available.</p>
                ) : (
                  <div className="mt-3 grid grid-cols-2 gap-2.5">
                    {priorityBreakdown.map((p) => (
                      <div
                        key={p.priority}
                        className="flex items-center justify-between rounded-xl border border-border bg-gradient-to-b from-ink-50/60 to-surface px-3 py-2 text-xs transition-colors hover:border-brand-200"
                      >
                        <span className="font-semibold text-ink-700">{p.label}</span>
                        <span className="font-display text-lg font-bold text-ink-900 tabular-nums">
                          {p.count}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          </div>

          {/* ── Recent Audit Events ──────────────────────── */}
          <section className="overflow-hidden rounded-2xl border border-border bg-surface shadow-card">
            <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3.5 sm:px-5 sm:py-4">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                  <Activity className="h-4 w-4" aria-hidden="true" />
                </span>
                <h2 className="font-display text-base font-semibold tracking-tight text-ink-900">
                  Recent Audit Events
                </h2>
              </div>
              <Link
                to="/admin/audit-logs"
                className="group inline-flex items-center gap-1 text-xs font-semibold text-brand-700 transition-colors hover:text-brand-800 whitespace-nowrap"
              >
                View audit ledger
                <ArrowRight
                  className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
            </div>
            {recentActivities.length === 0 ? (
              <div className="px-5 py-8 text-center text-sm text-ink-500">
                No recent audit events recorded yet.
              </div>
            ) : (
              <div className="divide-y divide-border/70">
                {recentActivities.slice(0, 6).map((act, i) => (
                  <motion.div
                    key={act.id}
                    initial={{ opacity: 0, x: -6 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.3, delay: i * 0.04 }}
                    className="flex flex-col gap-1 px-4 py-3 text-xs transition-colors hover:bg-ink-50 sm:flex-row sm:items-center sm:justify-between sm:gap-2 sm:px-5"
                  >
                    <div className="min-w-0">
                      <span className="mr-2 rounded-md bg-ink-900 px-2 py-0.5 font-mono text-[11px] font-semibold text-white">
                        {act.reportReference || 'SYSTEM'}
                      </span>
                      <span className="text-ink-700">{act.description}</span>
                    </div>
                    <span className="shrink-0 text-ink-500 tabular-nums">
                      {act.performedByName || 'System'} · {formatRelativeTime(act.createdAt)}
                    </span>
                  </motion.div>
                ))}
              </div>
            )}
          </section>
        </>
      ) : null}
    </DashboardLayout>
  );
}