import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Search,
  ListFilter,
  Flag,
  Layers,
  ArrowUpDown,
  Clock3,
  AlertTriangle,
  UserCheck,
  Sparkles,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { motion } from 'motion/react';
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
    <DashboardLayout title={title} breadcrumb={breadcrumb}>
      {/* ── Colored filter bar ─────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="relative overflow-hidden rounded-2xl border border-border p-4 shadow-soft"
      >
        <div aria-hidden="true" className="absolute inset-0 bg-mesh-warm" />
        <div aria-hidden="true" className="absolute inset-0 bg-grid opacity-30" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-warn-400/40 blur-3xl animate-drift-blob"
        />

        <div className="relative grid grid-cols-1 gap-3 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-center">
          <div className="relative sm:col-span-2 lg:min-w-56 lg:flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400"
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
              className="input pl-9"
            />
          </div>

          <div className="relative lg:w-40">
            <ListFilter
              className="pointer-events-none absolute left-3 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-ink-400"
              aria-hidden="true"
            />
            <select
              aria-label="Filter by status"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(0);
              }}
              className="input appearance-none pl-9 pr-8 text-sm"
            >
              <option value="">All Statuses</option>
              {REPORT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABELS[s]}
                </option>
              ))}
            </select>
          </div>

          <div className="relative lg:w-40">
            <Flag
              className="pointer-events-none absolute left-3 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-ink-400"
              aria-hidden="true"
            />
            <select
              aria-label="Filter by priority"
              value={priority}
              onChange={(e) => {
                setPriority(e.target.value);
                setPage(0);
              }}
              className="input appearance-none pl-9 pr-8 text-sm"
            >
              <option value="">All Priorities</option>
              {REPORT_PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {PRIORITY_LABELS[p]}
                </option>
              ))}
            </select>
          </div>

          <div className="relative lg:w-44">
            <Layers
              className="pointer-events-none absolute left-3 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-ink-400"
              aria-hidden="true"
            />
            <select
              aria-label="Filter by category"
              value={categoryId}
              onChange={(e) => {
                setCategoryId(e.target.value);
                setPage(0);
              }}
              className="input appearance-none pl-9 pr-8 text-sm"
            >
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="relative lg:w-44">
            <ArrowUpDown
              className="pointer-events-none absolute left-3 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-ink-400"
              aria-hidden="true"
            />
            <select
              aria-label="Sort reports"
              value={`${sortBy}:${sortDir}`}
              onChange={(e) => {
                const [sb, sd] = e.target.value.split(':');
                setSortBy(sb);
                setSortDir(sd as 'asc' | 'desc');
              }}
              className="input appearance-none pl-9 pr-8 text-sm"
            >
              <option value="createdAt:desc">Newest first</option>
              <option value="createdAt:asc">Oldest first</option>
              <option value="dueDate:asc">Due date earliest</option>
              <option value="priority:desc">Priority</option>
            </select>
          </div>

          <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-white/70 bg-white/70 px-3 text-sm font-semibold text-ink-700 shadow-soft backdrop-blur transition-colors hover:bg-white">
            <input
              type="checkbox"
              checked={overdueOnly}
              onChange={(e) => {
                setOverdueOnly(e.target.checked);
                setPage(0);
              }}
              className="h-4 w-4 rounded border-ink-300 accent-danger-600"
            />
            <span className="inline-flex items-center gap-1">
              <AlertTriangle className="h-3.5 w-3.5 text-danger-500" aria-hidden="true" />
              Overdue only
            </span>
          </label>
        </div>
      </motion.div>

      {bannerMsg && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-accent-200/80 bg-accent-50 px-4 py-3 text-sm text-accent-800 animate-fade-up"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-accent-600" aria-hidden="true" />
          <span className="font-medium">{bannerMsg}</span>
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
        <>
          {/* ── Mobile card list ─────────────────────── */}
          <div className="space-y-3 md:hidden">
            {reports.map((rep, i) => (
              <motion.div
                key={rep.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: i * 0.04 }}
                className="perspective-800"
              >
                <div
                  className={`card-3d relative overflow-hidden rounded-2xl border border-border bg-surface p-4 shadow-soft ${railForStatus(rep.status)}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-md bg-ink-900 px-2 py-0.5 font-mono text-xs font-semibold text-white">
                      {rep.referenceNumber}
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <StatusBadge status={rep.status} />
                      {rep.overdue && <OverdueFlag />}
                    </div>
                  </div>

                  <div className="mt-3">
                    <p className="font-semibold text-ink-900">{rep.title}</p>
                    <p className="mt-1 text-xs text-ink-500">
                      {rep.categoryName} · {rep.residentName} · {rep.location}
                    </p>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs text-ink-600">
                    <span>
                      Owner:{' '}
                      <strong className="font-semibold text-ink-800">
                        {rep.assignedStaffName || 'Unassigned'}
                      </strong>
                    </span>
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Clock3 className="h-3 w-3" aria-hidden="true" />
                      Due {formatDate(rep.dueDate)}
                    </span>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-3">
                    <PriorityBadge priority={rep.priority} />
                    <Link
                      to={`/reports/${rep.id}`}
                      className="btn btn-outline min-h-[44px] px-4 py-2 text-xs whitespace-nowrap"
                    >
                      Manage Report
                    </Link>
                  </div>

                  {allowAdminAssign && (
                    <div className="mt-3 flex items-center gap-2 border-t border-border pt-3">
                      <select
                        aria-label={`Assign staff for ${rep.referenceNumber}`}
                        value={draftAssignees[rep.id] ?? rep.assignedStaffId ?? ''}
                        onChange={(e) =>
                          setDraftAssignees((prev) => ({ ...prev, [rep.id]: e.target.value }))
                        }
                        className="input min-h-[44px] flex-1 text-xs"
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
                        className="btn btn-primary min-h-[44px] px-3.5 py-2 text-xs disabled:opacity-50"
                      >
                        <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        {assignBusyId === rep.id ? 'Saving...' : 'Assign'}
                      </button>
                    </div>
                  )}
                </div>
              </motion.div>
            ))}
          </div>

          {/* ── Desktop table ─────────────────────────── */}
          <div className="hidden overflow-hidden rounded-2xl border border-border bg-surface shadow-card md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-gradient-to-r from-warn-50 via-surface to-accent-50 text-xs font-semibold uppercase tracking-wider text-ink-500">
                  <tr>
                    <th className="px-4 py-3.5">Reference</th>
                    <th className="px-4 py-3.5">Issue &amp; Reporter</th>
                    <th className="px-4 py-3.5">Assignee</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5">Priority</th>
                    <th className="px-4 py-3.5">Due</th>
                    <th className="px-4 py-3.5 text-right">Manage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {reports.map((rep, i) => (
                    <motion.tr
                      key={rep.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ duration: 0.25, delay: i * 0.02 }}
                      className={`group transition-colors hover:bg-ink-50 ${railForStatus(rep.status)}`}
                    >
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <span className="rounded-md bg-ink-900 px-2 py-0.5 font-mono text-xs font-semibold text-white">
                          {rep.referenceNumber}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-ink-900 transition-colors group-hover:text-brand-700">
                          {rep.title}
                        </p>
                        <p className="mt-0.5 text-xs text-ink-500">
                          {rep.categoryName} · {rep.residentName} · {rep.location}
                        </p>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-xs text-ink-700">
                        {allowAdminAssign ? (
                          <div className="flex items-center gap-1.5">
                            <select
                              aria-label={`Assign staff for ${rep.referenceNumber}`}
                              value={draftAssignees[rep.id] ?? rep.assignedStaffId ?? ''}
                              onChange={(e) =>
                                setDraftAssignees((prev) => ({ ...prev, [rep.id]: e.target.value }))
                              }
                              className="input min-h-[36px] px-2 py-1 text-xs"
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
                              className="btn btn-primary min-h-[36px] px-2.5 py-1 text-xs disabled:opacity-50"
                            >
                              {assignBusyId === rep.id ? '...' : 'Assign'}
                            </button>
                          </div>
                        ) : (
                          rep.assignedStaffName || <span className="text-ink-400">Unassigned</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <StatusBadge status={rep.status} />
                          {rep.overdue && <OverdueFlag />}
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <PriorityBadge priority={rep.priority} />
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-xs text-ink-600 tabular-nums">
                        {formatDate(rep.dueDate)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-right">
                        <Link
                          to={`/reports/${rep.id}`}
                          className="btn btn-outline min-h-[36px] px-2.5 py-1 text-xs"
                        >
                          Manage
                        </Link>
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex flex-col gap-3 border-t border-border bg-gradient-to-r from-surface via-ink-50/60 to-surface px-4 py-3 text-xs text-ink-600 sm:flex-row sm:items-center sm:justify-between">
              <span className="inline-flex items-center gap-2 tabular-nums">
                <Sparkles className="h-3.5 w-3.5 text-warn-500" aria-hidden="true" />
                Showing <strong className="text-ink-900">{reports.length}</strong> of{' '}
                <strong className="text-ink-900">{totalElements}</strong> reports
              </span>
              <div className="flex items-center justify-between gap-2 sm:justify-end">
                <button
                  type="button"
                  disabled={page === 0}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  className="btn btn-outline min-h-[40px] px-3 py-1.5 text-xs disabled:opacity-50"
                >
                  <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  Previous
                </button>
                <span className="rounded-full bg-ink-100 px-2.5 py-1 font-semibold text-ink-700 tabular-nums">
                  Page {page + 1} of {totalPages}
                </span>
                <button
                  type="button"
                  disabled={page + 1 >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="btn btn-outline min-h-[40px] px-3 py-1.5 text-xs disabled:opacity-50"
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>

          {/* Mobile pagination */}
          <div className="flex flex-col gap-3 rounded-2xl border border-border bg-gradient-to-r from-surface via-ink-50/60 to-surface px-4 py-3 text-xs text-ink-600 shadow-soft sm:flex-row sm:items-center sm:justify-between md:hidden">
            <span className="tabular-nums">
              Showing <strong className="text-ink-900">{reports.length}</strong> of{' '}
              <strong className="text-ink-900">{totalElements}</strong> reports
            </span>
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                disabled={page === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                className="btn btn-outline min-h-[44px] px-3.5 py-2 text-xs disabled:opacity-50"
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Previous
              </button>
              <span className="rounded-full bg-ink-100 px-2.5 py-1 font-semibold text-ink-700 tabular-nums">
                Page {page + 1} of {totalPages}
              </span>
              <button
                type="button"
                disabled={page + 1 >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="btn btn-outline min-h-[44px] px-3.5 py-2 text-xs disabled:opacity-50"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </>
      )}
    </DashboardLayout>
  );
}