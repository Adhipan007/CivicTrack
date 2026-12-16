import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FilePlus2, ArrowRight, Bell } from 'lucide-react';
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

  return (
    <DashboardLayout
      title="Resident Dashboard"
      breadcrumb="Resident Portal / Overview"
      primaryAction={
        <Link
          to="/resident/report-new"
          className="inline-flex min-h-[44px] items-center gap-1.5 sm:gap-2 rounded-md bg-blue-700 px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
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
              <div key={i} className="h-28 rounded-lg border border-slate-200 bg-white p-5 animate-pulse" />
            ))}
          </div>
          <TableSkeleton rows={4} />
        </div>
      ) : data ? (
        <>
          <section aria-label="Report statistics" className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            <StatCard label="Total Reports" value={data.totalReports} hint="All submitted" />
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
            <StatCard
              label="In Progress"
              value={data.inProgressReports}
              tone="warning"
              hint="Active field work"
            />
            <StatCard
              label="Resolved"
              value={data.resolvedReports}
              tone="success"
              hint="Completed & closed"
            />
          </section>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Recent Reports */}
            <section className="lg:col-span-8 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-semibold text-slate-900">
                  Recent Reports
                </h2>
                <Link
                  to="/resident/reports"
                  className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800"
                >
                  <span>View all</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>

              {recentReports.length === 0 ? (
                <EmptyState
                  title="No reports submitted yet"
                  description="Submit your first community infrastructure issue to track its resolution."
                  action={
                    <Link
                      to="/resident/report-new"
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
                    >
                      Report an Issue
                    </Link>
                  }
                />
              ) : (
                <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
                  <div className="divide-y divide-slate-200">
                    {recentReports.map((rep) => (
                      <Link
                        key={rep.id}
                        to={`/reports/${rep.id}`}
                        className="block px-4 py-4 sm:px-5 hover:bg-slate-50 transition-colors"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                            <span className="font-mono font-semibold text-slate-800">
                              {rep.referenceNumber}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{rep.categoryName}</span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">{formatDate(rep.createdAt)}</span>
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                            <StatusBadge status={rep.status} />
                            <PriorityBadge priority={rep.priority} />
                            {rep.overdue && <OverdueFlag />}
                          </div>
                        </div>
                        <p className="mt-1.5 font-medium text-slate-900">{rep.title}</p>
                        <p className="mt-0.5 text-xs text-slate-600">{rep.location}</p>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </section>

            {/* Recent Notifications */}
            <section className="lg:col-span-4 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-semibold text-slate-900">
                  Recent Notifications
                </h2>
                <Link
                  to="/notifications"
                  className="text-xs font-medium text-blue-700 hover:text-blue-800"
                >
                  All alerts
                </Link>
              </div>

              <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
                {recentNotifications.length === 0 ? (
                  <div className="px-5 py-8 text-center text-sm text-slate-500">
                    <Bell className="mx-auto h-5 w-5 text-slate-400" aria-hidden="true" />
                    <p className="mt-2">No notifications yet.</p>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-200">
                    {recentNotifications.map((n) => (
                      <Link
                        key={n.id}
                        to={n.reportId ? `/reports/${n.reportId}` : '/notifications'}
                        className={`block px-4 py-3.5 hover:bg-slate-50 transition-colors ${
                          !n.isRead ? 'bg-blue-50/40' : ''
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-xs font-semibold text-slate-900">{n.title}</p>
                          <span className="text-[11px] text-slate-500 whitespace-nowrap tabular-nums">
                            {formatRelativeTime(n.createdAt)}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-600 line-clamp-2">{n.message}</p>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </section>
          </div>
        </>
      ) : null}
    </DashboardLayout>
  );
}
