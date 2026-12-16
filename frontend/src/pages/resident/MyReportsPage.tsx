import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FilePlus2, Search } from 'lucide-react';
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

  return (
    <DashboardLayout
      title="My Reports"
      breadcrumb="Resident Portal / My Reports"
      primaryAction={
        <Link
          to="/resident/report-new"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-blue-700 px-3.5 sm:px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 whitespace-nowrap shrink-0"
        >
          <FilePlus2 className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">Report Issue</span>
          <span className="sm:hidden">Report</span>
        </Link>
      }
    >
      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:flex lg:items-center">
        <div className="relative sm:col-span-2 lg:flex-1 lg:min-w-56">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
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
            className="min-h-[44px] w-full rounded-md border border-slate-300 py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
          />
        </div>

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
          className="min-h-[44px] w-full lg:w-auto rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-600 focus:outline-none"
        >
          <option value="">All Statuses</option>
          {REPORT_STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABELS[s]}
            </option>
          ))}
        </select>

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
          className="min-h-[44px] w-full lg:w-auto rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-600 focus:outline-none"
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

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
              className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
            >
              Submit New Issue
            </Link>
          }
        />
      ) : (
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          {/* Mobile card list */}
          <div className="divide-y divide-slate-200 md:hidden">
            {reports.map((rep) => (
              <div key={rep.id} className="p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-slate-800">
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
                    {rep.categoryName} · {rep.location}
                  </p>
                </div>
                <div className="flex items-center justify-between gap-3 pt-1">
                  <div className="flex items-center gap-2">
                    <PriorityBadge priority={rep.priority} />
                    <span className="text-xs text-slate-500 tabular-nums">
                      {formatDate(rep.createdAt)}
                    </span>
                  </div>
                  <Link
                    to={`/reports/${rep.id}`}
                    className="inline-flex min-h-[44px] items-center rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-blue-700 hover:bg-slate-50 whitespace-nowrap"
                  >
                    View Details →
                  </Link>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                <tr>
                  <th className="px-4 py-3">Reference</th>
                  <th className="px-4 py-3">Issue &amp; Location</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Priority</th>
                  <th className="px-4 py-3">Submitted</th>
                  <th className="px-4 py-3 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {reports.map((rep) => (
                  <tr key={rep.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-800 whitespace-nowrap">
                      {rep.referenceNumber}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900">{rep.title}</p>
                      <p className="text-xs text-slate-500">{rep.location}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                      {rep.categoryName}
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
                      {formatDate(rep.createdAt)}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <Link
                        to={`/reports/${rep.id}`}
                        className="text-xs font-medium text-blue-700 hover:text-blue-800"
                      >
                        View →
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
