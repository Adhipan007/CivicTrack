import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, UserCheck } from 'lucide-react';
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

  return (
    <DashboardLayout
      title="Staff Operations"
      breadcrumb="Staff Workspace / Overview"
      primaryAction={
        <Link
          to="/staff/assigned"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-blue-700 px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium text-white hover:bg-blue-800 whitespace-nowrap shrink-0"
        >
          <span className="hidden sm:inline">Assigned to Me</span>
          <span className="sm:hidden">Assigned</span>
        </Link>
      }
    >
      {error && <ErrorBanner message={error} onRetry={() => void load()} />}

      {loading && !data ? (
        <TableSkeleton rows={5} />
      ) : data ? (
        <>
          <section aria-label="Operational metrics" className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-6">
            <StatCard label="Assigned to Me" value={assignedToMeReports.length} tone="accent" />
            <StatCard label="Total Reports" value={data.totalReports} />
            <StatCard label="Open" value={data.openReports} />
            <StatCard label="In Progress" value={data.inProgressReports} tone="warning" />
            <StatCard label="Resolved" value={data.resolvedReports} tone="success" />
            <StatCard label="Overdue" value={data.overdueReports} tone="danger" />
          </section>

          <section aria-label="Assigned to Me" className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <UserCheck className="h-4 w-4 text-blue-700" aria-hidden="true" />
                <h2 className="font-display text-base font-semibold text-slate-900">
                  Assigned to Me
                </h2>
                <span className="rounded bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-700 tabular-nums">
                  {assignedToMeReports.length}
                </span>
              </div>
              <Link
                to="/staff/assigned"
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800"
              >
                <span>View full assigned queue</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            {assignedToMeReports.length === 0 ? (
              <EmptyState
                title="No complaints assigned to you yet"
                description="Complaints assigned to your account by an administrator will appear here immediately."
              />
            ) : (
              <div className="overflow-hidden rounded-lg border border-slate-200 bg-white divide-y divide-slate-200">
                {assignedToMeReports.slice(0, 6).map((rep) => (
                  <Link
                    key={rep.id}
                    to={`/reports/${rep.id}`}
                    className="block px-4 py-4 sm:px-5 hover:bg-slate-50 transition-colors"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span className="font-mono font-semibold text-slate-900">
                          {rep.referenceNumber}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{rep.categoryName}</span>
                        <span aria-hidden="true">·</span>
                        <span>Due {formatDate(rep.dueDate)}</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <StatusBadge status={rep.status} />
                        <PriorityBadge priority={rep.priority} />
                        {rep.overdue && <OverdueFlag />}
                      </div>
                    </div>
                    <p className="mt-1.5 font-medium text-slate-900">{rep.title}</p>
                    <p className="mt-0.5 text-xs text-slate-600">
                      {rep.location} · Reporter: {rep.residentName || 'Resident'}
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </section>

          <div className="grid gap-6 lg:grid-cols-12">
            <section className="lg:col-span-7 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-semibold text-slate-900">
                  Urgent &amp; Overdue Queue
                </h2>
                <Link
                  to="/staff/reports"
                  className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800"
                >
                  <span>Full queue</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>

              {priorityQueue.length === 0 ? (
                <EmptyState
                  title="No overdue or urgent reports"
                  description="All active issues are currently within SLA target dates."
                />
              ) : (
                <div className="overflow-hidden rounded-lg border border-slate-200 bg-white divide-y divide-slate-200">
                  {priorityQueue.map((rep) => (
                    <Link
                      key={rep.id}
                      to={`/reports/${rep.id}`}
                      className="block px-4 py-4 sm:px-5 hover:bg-slate-50 transition-colors"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          <span className="font-mono font-semibold text-slate-900">
                            {rep.referenceNumber}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{rep.categoryName}</span>
                          <span aria-hidden="true">·</span>
                          <span>Due {formatDate(rep.dueDate)}</span>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <StatusBadge status={rep.status} />
                          <PriorityBadge priority={rep.priority} />
                          {rep.overdue && <OverdueFlag />}
                        </div>
                      </div>
                      <p className="mt-1.5 font-medium text-slate-900">{rep.title}</p>
                      <p className="mt-0.5 text-xs text-slate-600">
                        {rep.location} · Owner: {rep.assignedStaffName || 'Unassigned'}
                      </p>
                    </Link>
                  ))}
                </div>
              )}
            </section>

            <section className="lg:col-span-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-semibold text-slate-900">
                  Recent Activities
                </h2>
                <Link
                  to="/staff/activity"
                  className="text-xs font-medium text-blue-700 hover:text-blue-800"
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
                <div className="overflow-hidden rounded-lg border border-slate-200 bg-white divide-y divide-slate-200">
                  {recentActivities.map((act) => (
                    <Link
                      key={act.id}
                      to={`/reports/${act.reportId}`}
                      className="flex items-start gap-2.5 px-4 py-3.5 text-xs hover:bg-slate-50 transition-colors"
                    >
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-700" aria-hidden="true" />
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-slate-900">{act.description}</p>
                        <p className="mt-0.5 text-slate-500">
                          <span className="font-mono">{act.reportReference}</span> · {act.performedByName}{' '}
                          · {formatRelativeTime(act.createdAt)}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </section>
          </div>
        </>
      ) : null}
    </DashboardLayout>
  );
}
