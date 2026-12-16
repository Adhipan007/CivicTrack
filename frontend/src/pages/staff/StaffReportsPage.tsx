import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Search } from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { EmptyState, ErrorBanner, TableSkeleton } from '../../components/FeedbackStates';
import { OverdueFlag, PriorityBadge, StatusBadge } from '../../components/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import {
  CategoryDTO,
  PRIORITY_LABELS,
  REPORT_PRIORITIES,
  REPORT_STATUSES,
  ReportDTO,
  STATUS_LABELS,
  UserDTO,
  canAssignReport,
  filterReportsAssignedToStaff,
} from '../../shared/civicDomain';
import { categoryService, reportService, userService } from '../../services/civicService';
import { extractApiError } from '../../services/api';
import { formatDate } from '../../utils/format';

export function StaffReportsPage({
  assignedOnly = false,
  adminView = false,
}: {
  assignedOnly?: boolean;
  adminView?: boolean;
}) {
  const { user } = useAuth();
  const [reports, setReports] = useState<ReportDTO[]>([]);
  const [categories, setCategories] = useState<CategoryDTO[]>([]);
  const [staffList, setStaffList] = useState<UserDTO[]>([]);
  const [draftAssignees, setDraftAssignees] = useState<Record<string, string>>({});
  const [assignBusyId, setAssignBusyId] = useState<string | null>(null);
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [sortBy, setSortBy] = useState(assignedOnly ? 'updatedAt' : 'createdAt');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const allowAdminAssign = adminView && canAssignReport(user?.role);

  useEffect(() => {
    categoryService.list().then(setCategories).catch(() => {});
  }, []);

  useEffect(() => {
    if (!allowAdminAssign) {
      setStaffList([]);
      return;
    }
    userService
      .list({ role: 'STAFF', status: 'ACTIVE', size: 50 })
      .then((res) => setStaffList(res.content))
      .catch(() => {});
  }, [allowAdminAssign]);

  const loadReports = useCallback(async () => {
    if (assignedOnly && !user?.id) {
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const commonParams = {
        search: search.trim() || undefined,
        status: status || undefined,
        priority: priority || undefined,
        categoryId: categoryId || undefined,
        overdue: overdueOnly ? true : undefined,
        sortBy,
        sortDir,
        page,
        size: 12,
      };
      const res = assignedOnly
        ? await reportService.listAssigned(commonParams)
        : await reportService.listAll(commonParams);
      const nextReports =
        assignedOnly && user?.id
          ? filterReportsAssignedToStaff(res.content, user.id)
          : res.content;
      setReports(nextReports);
      setTotalPages(res.totalPages);
      setTotalElements(assignedOnly && user?.id ? nextReports.length : res.totalElements);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load reports.').message);
    } finally {
      setLoading(false);
    }
  }, [search, status, priority, categoryId, assignedOnly, user?.id, overdueOnly, sortBy, sortDir, page]);

  useEffect(() => {
    void loadReports();
  }, [loadReports]);

  const handleAdminAssign = async (rep: ReportDTO) => {
    if (!allowAdminAssign) return;
    const targetStaffId = draftAssignees[rep.id] ?? rep.assignedStaffId ?? '';
    if (!targetStaffId) return;
    setAssignBusyId(rep.id);
    setError(null);
    setBannerMsg(null);
    try {
      const updated = await reportService.assign(rep.id, targetStaffId);
      setBannerMsg(
        `Assigned ${updated.referenceNumber} to ${updated.assignedStaffName || 'selected staff'}.`
      );
      await loadReports();
    } catch (err) {
      setError(extractApiError(err, 'Failed to assign report.').message);
    } finally {
      setAssignBusyId(null);
    }
  };

  const title = adminView
    ? 'Report Management'
    : assignedOnly
    ? 'Assigned to Me'
    : 'All Incoming Reports';

  const breadcrumb = adminView
    ? 'Admin Console / Report Management'
    : assignedOnly
    ? 'Staff Workspace / Assigned Queue'
    : 'Staff Workspace / All Reports';

  return (
    <DashboardLayout title={title} breadcrumb={breadcrumb}>
      <div className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-center">
        <div className="relative sm:col-span-2 lg:flex-1 lg:min-w-56">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <label htmlFor="staff-reports-search" className="sr-only">
            Search reports
          </label>
          <input
            id="staff-reports-search"
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
            placeholder="Search reference, title, street, or resident..."
            className="min-h-[44px] w-full rounded-md border border-slate-300 py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
          />
        </div>

        <select
          aria-label="Filter by status"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(0);
          }}
          className="min-h-[44px] w-full lg:w-auto rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700"
        >
          <option value="">All Statuses</option>
          {REPORT_STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABELS[s]}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by priority"
          value={priority}
          onChange={(e) => {
            setPriority(e.target.value);
            setPage(0);
          }}
          className="min-h-[44px] w-full lg:w-auto rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700"
        >
          <option value="">All Priorities</option>
          {REPORT_PRIORITIES.map((p) => (
            <option key={p} value={p}>
              {PRIORITY_LABELS[p]}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by category"
          value={categoryId}
          onChange={(e) => {
            setCategoryId(e.target.value);
            setPage(0);
          }}
          className="min-h-[44px] w-full lg:w-auto rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700"
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>

        <select
          aria-label="Sort reports"
          value={`${sortBy}:${sortDir}`}
          onChange={(e) => {
            const [sb, sd] = e.target.value.split(':');
            setSortBy(sb);
            setSortDir(sd as 'asc' | 'desc');
          }}
          className="min-h-[44px] w-full lg:w-auto rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700"
        >
          <option value="createdAt:desc">Newest first</option>
          <option value="createdAt:asc">Oldest first</option>
          <option value="dueDate:asc">Due date earliest</option>
          <option value="priority:desc">Priority</option>
        </select>

        <label className="inline-flex min-h-[44px] items-center gap-2 text-sm font-medium text-slate-700 px-1">
          <input
            type="checkbox"
            checked={overdueOnly}
            onChange={(e) => {
              setOverdueOnly(e.target.checked);
              setPage(0);
            }}
            className="h-4 w-4 rounded border-slate-300 text-blue-700"
          />
          <span>Overdue only</span>
        </label>
      </div>

      {bannerMsg && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
          <span>{bannerMsg}</span>
        </div>
      )}

      {error && <ErrorBanner message={error} onRetry={() => void loadReports()} />}

      {loading ? (
        <TableSkeleton rows={6} />
      ) : reports.length === 0 ? (
        <EmptyState
          title="No reports match your filters"
          description="Try clearing search keywords or switching the status/priority filters."
        />
      ) : (
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          {/* Mobile card list */}
          <div className="divide-y divide-slate-200 md:hidden">
            {reports.map((rep) => (
              <div key={rep.id} className="p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-slate-900">
                    {rep.referenceNumber}
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <StatusBadge status={rep.status} />
                    {rep.overdue && <OverdueFlag />}
                  </div>
                </div>
                <div>
                  <p className="font-medium text-slate-900">{rep.title}</p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {rep.categoryName} · {rep.residentName} · {rep.location}
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                  <span>
                    Owner:{' '}
                    <strong className="font-medium text-slate-800">
                      {rep.assignedStaffName || 'Unassigned'}
                    </strong>
                  </span>
                  <span className="tabular-nums">Due {formatDate(rep.dueDate)}</span>
                </div>
                <div className="flex items-center justify-between gap-3 pt-1">
                  <PriorityBadge priority={rep.priority} />
                  <Link
                    to={`/reports/${rep.id}`}
                    className="inline-flex min-h-[44px] items-center rounded-md border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                  >
                    Manage Report
                  </Link>
                </div>
                {allowAdminAssign && (
                  <div className="flex items-center gap-2 border-t border-slate-100 pt-2.5">
                    <select
                      aria-label={`Assign staff for ${rep.referenceNumber}`}
                      value={draftAssignees[rep.id] ?? rep.assignedStaffId ?? ''}
                      onChange={(e) =>
                        setDraftAssignees((prev) => ({ ...prev, [rep.id]: e.target.value }))
                      }
                      className="min-h-[44px] flex-1 rounded-md border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900"
                    >
                      <option value="">Select staff...</option>
                      {staffList.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.fullName}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={
                        assignBusyId === rep.id ||
                        !(draftAssignees[rep.id] ?? rep.assignedStaffId)
                      }
                      onClick={() => void handleAdminAssign(rep)}
                      className="min-h-[44px] rounded-md bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50"
                    >
                      {assignBusyId === rep.id ? 'Saving...' : 'Assign'}
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Desktop table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                <tr>
                  <th className="px-4 py-3">Reference</th>
                  <th className="px-4 py-3">Issue &amp; Reporter</th>
                  <th className="px-4 py-3">Assignee</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Priority</th>
                  <th className="px-4 py-3">Due</th>
                  <th className="px-4 py-3 text-right">Manage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {reports.map((rep) => (
                  <tr key={rep.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-900 whitespace-nowrap">
                      {rep.referenceNumber}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900">{rep.title}</p>
                      <p className="text-xs text-slate-500">
                        {rep.categoryName} · {rep.residentName} · {rep.location}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700 whitespace-nowrap">
                      {allowAdminAssign ? (
                        <div className="flex items-center gap-1.5">
                          <select
                            aria-label={`Assign staff for ${rep.referenceNumber}`}
                            value={draftAssignees[rep.id] ?? rep.assignedStaffId ?? ''}
                            onChange={(e) =>
                              setDraftAssignees((prev) => ({ ...prev, [rep.id]: e.target.value }))
                            }
                            className="min-h-[36px] rounded-md border border-slate-300 bg-white px-2 py-1 text-xs text-slate-900"
                          >
                            <option value="">Unassigned</option>
                            {staffList.map((s) => (
                              <option key={s.id} value={s.id}>
                                {s.fullName}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            disabled={
                              assignBusyId === rep.id ||
                              !(draftAssignees[rep.id] ?? rep.assignedStaffId)
                            }
                            onClick={() => void handleAdminAssign(rep)}
                            className="min-h-[36px] rounded-md bg-slate-900 px-2.5 py-1 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50"
                          >
                            {assignBusyId === rep.id ? '...' : 'Assign'}
                          </button>
                        </div>
                      ) : (
                        rep.assignedStaffName || <span className="text-slate-400">Unassigned</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <StatusBadge status={rep.status} />
                        {rep.overdue && <OverdueFlag />}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <PriorityBadge priority={rep.priority} />
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap tabular-nums">
                      {formatDate(rep.dueDate)}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <Link
                        to={`/reports/${rep.id}`}
                        className="inline-flex items-center rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        Manage
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col gap-3 border-t border-slate-200 px-4 py-3 text-xs text-slate-600 sm:flex-row sm:items-center sm:justify-between">
            <span className="tabular-nums">
              Showing {reports.length} of {totalElements} reports
            </span>
            <div className="flex items-center justify-between gap-2 sm:justify-end">
              <button
                type="button"
                disabled={page === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                className="min-h-[44px] rounded border border-slate-300 px-3.5 py-2 hover:bg-slate-50 disabled:opacity-50"
              >
                Previous
              </button>
              <span className="tabular-nums">
                Page {page + 1} of {totalPages}
              </span>
              <button
                type="button"
                disabled={page + 1 >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="min-h-[44px] rounded border border-slate-300 px-3.5 py-2 hover:bg-slate-50 disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
