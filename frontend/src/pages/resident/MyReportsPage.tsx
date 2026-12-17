import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FilePlus2,
  Search,
  Filter,
  Layers,
  ListFilter,
  ChevronLeft,
  ChevronRight,
  Clock3,
  MapPin,
  Sparkles,
} from 'lucide-react';
import { motion } from 'motion/react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { EmptyState, ErrorBanner, TableSkeleton } from '../../components/FeedbackStates';
import { OverdueFlag, PriorityBadge, StatusBadge } from '../../components/StatusBadge';
import { CategoryDTO, REPORT_STATUSES, ReportDTO, STATUS_LABELS } from '../../shared/civicDomain';
import { categoryService, reportService } from '../../services/civicService';
import { extractApiError } from '../../services/api';
import { formatDate } from '../../utils/format';

export function MyReportsPage() {
  const [reports, setReports] = useState<ReportDTO[]>([]);
  const [categories, setCategories] = useState<CategoryDTO[]>([]);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    categoryService.list().then(setCategories).catch(() => {});
  }, []);

  const loadReports = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await reportService.listMy({
        search: search.trim() || undefined,
        status: status || undefined,
        categoryId: categoryId || undefined,
        page,
        size: 10,
      });
      setReports(res.content);
      setTotalPages(res.totalPages);
      setTotalElements(res.totalElements);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load your reports.').message);
    } finally {
      setLoading(false);
    }
  }, [search, status, categoryId, page]);

  useEffect(() => {
    void loadReports();
  }, [loadReports]);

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

  const hasFilters = Boolean(search || status || categoryId);

  return (
    <DashboardLayout
      title="My Reports"
      breadcrumb="Resident Portal / My Reports"
      primaryAction={
        <Link
          to="/resident/report-new"
          className="btn btn-primary min-h-[44px] px-3.5 py-2 text-sm whitespace-nowrap shrink-0 sm:px-4"
        >
          <FilePlus2 className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">Report Issue</span>
          <span className="sm:hidden">Report</span>
        </Link>
      }
    >
      {/* ── Colored filter bar ────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="relative overflow-hidden rounded-2xl border border-border p-4 shadow-soft"
      >
        <div aria-hidden="true" className="absolute inset-0 bg-mesh-cool" />
        <div aria-hidden="true" className="absolute inset-0 bg-grid opacity-30" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-brand-400/40 blur-3xl animate-drift-blob"
        />

        <div className="relative grid grid-cols-1 gap-3 sm:grid-cols-2 lg:flex lg:items-center">
          <div className="relative sm:col-span-2 lg:min-w-56 lg:flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400"
              aria-hidden="true"
            />
            <label htmlFor="my-reports-search" className="sr-only">
              Search reports
            </label>
            <input
              id="my-reports-search"
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(0);
              }}
              placeholder="Search by reference, title, or street..."
              className="input pl-9"
            />
          </div>

          <div className="relative lg:w-48">
            <ListFilter
              className="pointer-events-none absolute left-3 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-ink-400"
              aria-hidden="true"
            />
            <label htmlFor="my-reports-status" className="sr-only">
              Filter by status
            </label>
            <select
              id="my-reports-status"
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

          <div className="relative lg:w-48">
            <Layers
              className="pointer-events-none absolute left-3 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-ink-400"
              aria-hidden="true"
            />
            <label htmlFor="my-reports-category" className="sr-only">
              Filter by category
            </label>
            <select
              id="my-reports-category"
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
        </div>

        {hasFilters && (
          <div className="relative mt-3 flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1 rounded-full bg-white/80 px-2.5 py-1 font-semibold text-brand-700 backdrop-blur">
              <Filter className="h-3 w-3" aria-hidden="true" />
              Filters active
            </span>
            {search && (
              <span className="rounded-full bg-white/80 px-2.5 py-1 font-mono text-ink-600 backdrop-blur">
                "{search}"
              </span>
            )}
            {status && (
              <span className="rounded-full bg-white/80 px-2.5 py-1 font-semibold text-brand-700 backdrop-blur">
                {STATUS_LABELS[status as keyof typeof STATUS_LABELS] || status}
              </span>
            )}
          </div>
        )}
      </motion.div>

      {error && <ErrorBanner message={error} onRetry={() => void loadReports()} />}

      {loading ? (
        <TableSkeleton rows={5} />
      ) : reports.length === 0 ? (
        <EmptyState
          title="No matching reports"
          description={
            search || status || categoryId
              ? 'Adjust your filters or clear search criteria to see your submitted issues.'
              : 'You have not submitted any community issues yet.'
          }
          action={
            <Link
              to="/resident/report-new"
              className="btn btn-primary min-h-[44px] px-4 py-2 text-sm"
            >
              <FilePlus2 className="h-4 w-4" aria-hidden="true" />
              Submit New Issue
            </Link>
          }
        />
      ) : (
        <>
          {/* ── Mobile card list ─────────────────────────── */}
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
                    <p className="mt-1 flex items-center gap-1 text-xs text-ink-500">
                      <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                      {rep.categoryName} · {rep.location}
                    </p>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-3 border-t border-border pt-3">
                    <div className="flex items-center gap-2">
                      <PriorityBadge priority={rep.priority} />
                      <span className="inline-flex items-center gap-1 text-xs text-ink-400 tabular-nums">
                        <Clock3 className="h-3 w-3" aria-hidden="true" />
                        {formatDate(rep.createdAt)}
                      </span>
                    </div>
                    <Link
                      to={`/reports/${rep.id}`}
                      className="btn btn-outline min-h-[44px] px-3.5 py-2 text-xs whitespace-nowrap"
                    >
                      View Details →
                    </Link>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>

          {/* ── Desktop table ────────────────────────────── */}
          <div className="hidden overflow-hidden rounded-2xl border border-border bg-surface shadow-card md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="relative border-b border-border bg-gradient-to-r from-brand-50 via-surface to-accent-50 text-xs font-semibold uppercase tracking-wider text-ink-500">
                  <tr>
                    <th className="px-4 py-3.5">Reference</th>
                    <th className="px-4 py-3.5">Issue &amp; Location</th>
                    <th className="px-4 py-3.5">Category</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5">Priority</th>
                    <th className="px-4 py-3.5">Submitted</th>
                    <th className="px-4 py-3.5 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {reports.map((rep, i) => (
                    <motion.tr
                      key={rep.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ duration: 0.25, delay: i * 0.03 }}
                      className={`group transition-colors hover:bg-brand-50/40 ${railForStatus(rep.status)}`}
                    >
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span className="rounded-md bg-ink-900 px-2 py-0.5 font-mono text-xs font-semibold text-white">
                          {rep.referenceNumber}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-ink-900 transition-colors group-hover:text-brand-700">
                          {rep.title}
                        </p>
                        <p className="mt-0.5 flex items-center gap-1 text-xs text-ink-500">
                          <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                          {rep.location}
                        </p>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-xs font-medium text-ink-600">
                        {rep.categoryName}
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
                      <td className="whitespace-nowrap px-4 py-3.5 text-xs text-ink-500 tabular-nums">
                        {formatDate(rep.createdAt)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-right">
                        <Link
                          to={`/reports/${rep.id}`}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 transition-colors hover:text-brand-800"
                        >
                          View
                          <ChevronRight
                            className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                            aria-hidden="true"
                          />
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
                <Sparkles className="h-3.5 w-3.5 text-brand-500" aria-hidden="true" />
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

          {/* Mobile pagination (below cards) */}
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