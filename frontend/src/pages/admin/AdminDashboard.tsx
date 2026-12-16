import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, UserPlus } from 'lucide-react';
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
          className="inline-flex min-h-[44px] items-center rounded-md bg-blue-700 px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium text-white hover:bg-blue-800 whitespace-nowrap shrink-0"
        >
          Manage Staff
        </Link>
      }
    >
      {bannerMsg && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
          <span>{bannerMsg}</span>
        </div>
      )}

      {error && <ErrorBanner message={error} onRetry={() => void load()} />}

      {loading && !data ? (
        <TableSkeleton rows={6} />
      ) : data ? (
        <>
          <section aria-label="Platform statistics" className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            <StatCard
              label="Total Users"
              value={data.totalUsers}
              hint={`${data.totalResidents} residents · ${data.totalStaff} staff`}
            />
            <StatCard label="Total Reports" value={data.totalReports} />
            <StatCard
              label="Open Reports"
              value={data.openReports}
              tone="accent"
              hint={`${data.inProgressReports} in progress`}
            />
            <StatCard
              label="Resolved / Overdue"
              value={`${data.resolvedReports} / ${data.overdueReports}`}
              tone={data.overdueReports > 0 ? 'danger' : 'success'}
              hint="Resolved vs overdue"
            />
          </section>

          {/* Assign Work to Staff (Admin-only module) */}
          <section
            aria-label="Assign Work"
            className="overflow-hidden rounded-lg border border-slate-200 bg-white"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3.5 sm:px-5 sm:py-4">
              <div className="flex items-center gap-2">
                <UserPlus className="h-4 w-4 text-blue-700" aria-hidden="true" />
                <h2 className="font-display text-base font-semibold text-slate-900">
                  Assign Work to Staff
                </h2>
              </div>
              <div className="flex items-center gap-3">
                <label className="inline-flex min-h-[36px] items-center gap-2 text-xs font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={showUnassignedOnly}
                    onChange={(e) => setShowUnassignedOnly(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-blue-700"
                  />
                  <span>Unassigned only</span>
                </label>
                <Link
                  to="/admin/reports"
                  className="text-xs font-medium text-blue-700 hover:underline whitespace-nowrap"
                >
                  All reports →
                </Link>
              </div>
            </div>

            {assignableReports.length === 0 ? (
              <div className="p-5">
                <EmptyState
                  title={showUnassignedOnly ? 'All incoming reports are assigned' : 'No reports available'}
                  description={
                    showUnassignedOnly
                      ? 'Uncheck "Unassigned only" to reassign existing complaints to another staff member.'
                      : 'Submitted citizen reports will appear here for staff assignment.'
                  }
                />
              </div>
            ) : (
              <div className="divide-y divide-slate-200">
                {assignableReports.slice(0, 8).map((rep) => {
                  const selectedStaffId = draftAssignees[rep.id] ?? rep.assignedStaffId ?? '';
                  const busy = assignBusyId === rep.id;
                  return (
                    <div
                      key={rep.id}
                      className="flex flex-col gap-3 px-4 py-3.5 sm:px-5 lg:flex-row lg:items-center lg:justify-between"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          <Link
                            to={`/reports/${rep.id}`}
                            className="font-mono font-semibold text-blue-700 hover:underline"
                          >
                            {rep.referenceNumber}
                          </Link>
                          <span aria-hidden="true">·</span>
                          <span>{rep.categoryName}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">Due {formatDate(rep.dueDate)}</span>
                          <StatusBadge status={rep.status} />
                          <PriorityBadge priority={rep.priority} />
                        </div>
                        <p className="truncate font-medium text-sm text-slate-900">{rep.title}</p>
                        <p className="text-xs text-slate-500">
                          {rep.location} · Current owner:{' '}
                          <strong className="font-medium text-slate-700">
                            {rep.assignedStaffName || 'Unassigned'}
                          </strong>
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <select
                          aria-label={`Select staff for ${rep.referenceNumber}`}
                          value={selectedStaffId}
                          onChange={(e) =>
                            setDraftAssignees((prev) => ({ ...prev, [rep.id]: e.target.value }))
                          }
                          className="min-h-[44px] flex-1 sm:w-52 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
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
                          className="min-h-[44px] rounded-md bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap"
                        >
                          {busy ? 'Assigning...' : 'Assign'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Category Statistics */}
            <section className="lg:col-span-7 overflow-hidden rounded-lg border border-slate-200 bg-white">
              <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-4 py-3.5 sm:px-5 sm:py-4">
                <h2 className="font-display text-base font-semibold text-slate-900">
                  Category Statistics
                </h2>
                <Link to="/admin/categories" className="text-xs font-medium text-blue-700 hover:underline whitespace-nowrap">
                  Manage categories
                </Link>
              </div>
              {categoryStats.length === 0 ? (
                <div className="px-5 py-8 text-center text-sm text-slate-500">
                  No categories configured yet.
                </div>
              ) : (
                <>
                  {/* Mobile cards */}
                  <div className="divide-y divide-slate-200 sm:hidden">
                    {categoryStats.map((c) => (
                      <div key={c.categoryId} className="px-4 py-3.5 space-y-2">
                        <p className="font-medium text-sm text-slate-900">{c.categoryName}</p>
                        <div className="grid grid-cols-3 gap-2 text-xs">
                          <div className="rounded border border-slate-200 bg-slate-50 px-2.5 py-1.5">
                            <span className="block text-[11px] text-slate-500">Total</span>
                            <span className="font-semibold text-slate-900 tabular-nums">{c.total}</span>
                          </div>
                          <div className="rounded border border-amber-200 bg-amber-50/50 px-2.5 py-1.5">
                            <span className="block text-[11px] text-amber-800">Open</span>
                            <span className="font-semibold text-amber-800 tabular-nums">{c.open}</span>
                          </div>
                          <div className="rounded border border-emerald-200 bg-emerald-50/50 px-2.5 py-1.5">
                            <span className="block text-[11px] text-emerald-800">Resolved</span>
                            <span className="font-semibold text-emerald-800 tabular-nums">{c.resolved}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Desktop table */}
                  <div className="hidden sm:block overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                        <tr>
                          <th className="px-5 py-2.5">Category</th>
                          <th className="px-5 py-2.5 text-right">Total</th>
                          <th className="px-5 py-2.5 text-right">Unresolved</th>
                          <th className="px-5 py-2.5 text-right">Resolved</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {categoryStats.map((c) => (
                          <tr key={c.categoryId}>
                            <td className="px-5 py-3 font-medium text-slate-900">{c.categoryName}</td>
                            <td className="px-5 py-3 text-right tabular-nums text-slate-700">{c.total}</td>
                            <td className="px-5 py-3 text-right tabular-nums text-amber-700">{c.open}</td>
                            <td className="px-5 py-3 text-right tabular-nums text-emerald-700">{c.resolved}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </section>

            {/* Status & Priority Breakdown */}
            <section className="lg:col-span-5 rounded-lg border border-slate-200 bg-white p-4 sm:p-5 space-y-5">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900">
                  Report Status Breakdown
                </h2>
                {statusBreakdown.length === 0 ? (
                  <p className="mt-3 text-xs text-slate-500">No status breakdown data available.</p>
                ) : (
                  <div className="mt-3 space-y-2.5">
                    {statusBreakdown.map((item) => {
                      const pct =
                        data.totalReports > 0
                          ? Math.round((item.count / data.totalReports) * 100)
                          : 0;
                      return (
                        <div key={item.status} className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span className="font-medium text-slate-700">{item.label}</span>
                            <span className="tabular-nums text-slate-600">
                              {item.count} ({pct}%)
                            </span>
                          </div>
                          <div className="h-2 w-full overflow-hidden rounded-sm bg-slate-100">
                            <div
                              className="h-full bg-blue-700"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="border-t border-slate-200 pt-4">
                <h3 className="font-display text-sm font-semibold text-slate-900">
                  Priority Distribution
                </h3>
                {priorityBreakdown.length === 0 ? (
                  <p className="mt-3 text-xs text-slate-500">No priority data available.</p>
                ) : (
                  <div className="mt-3 grid grid-cols-2 gap-2.5">
                    {priorityBreakdown.map((p) => (
                      <div
                        key={p.priority}
                        className="flex items-center justify-between rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
                      >
                        <span className="font-medium text-slate-700">{p.label}</span>
                        <span className="font-semibold text-slate-900 tabular-nums">{p.count}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          </div>

          <section className="overflow-hidden rounded-lg border border-slate-200 bg-white">
            <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-4 py-3.5 sm:px-5 sm:py-4">
              <h2 className="font-display text-base font-semibold text-slate-900">
                Recent Audit Events
              </h2>
              <Link to="/admin/audit-logs" className="text-xs font-medium text-blue-700 hover:underline whitespace-nowrap">
                View audit ledger →
              </Link>
            </div>
            {recentActivities.length === 0 ? (
              <div className="px-5 py-8 text-center text-sm text-slate-500">
                No recent audit events recorded yet.
              </div>
            ) : (
              <div className="divide-y divide-slate-200">
                {recentActivities.slice(0, 6).map((act) => (
                  <div key={act.id} className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-2 sm:px-5 text-xs">
                    <div className="min-w-0">
                      <span className="font-mono font-semibold text-slate-900 mr-2">
                        {act.reportReference || 'SYSTEM'}
                      </span>
                      <span className="text-slate-700">{act.description}</span>
                    </div>
                    <span className="text-slate-500 tabular-nums shrink-0">
                      {act.performedByName || 'System'} · {formatRelativeTime(act.createdAt)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      ) : null}
    </DashboardLayout>
  );
}
