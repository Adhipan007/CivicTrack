import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  ListFilter,
  Activity,
  Clock3,
  User,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  ScrollText,
} from 'lucide-react';
import { motion } from 'motion/react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { EmptyState, ErrorBanner, TableSkeleton } from '../../components/FeedbackStates';
import { ActivityLogDTO } from '../../shared/civicDomain';
import { adminService } from '../../services/civicService';
import { extractApiError } from '../../services/api';
import { formatDateTime } from '../../utils/format';

export function ActivityLogsView({ adminMode = false }: { adminMode?: boolean }) {
  const [logs, setLogs] = useState<ActivityLogDTO[]>([]);
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminService.getAuditLogs({
        search: search.trim() || undefined,
        action: actionFilter || undefined,
        page,
        size: 15,
      });
      setLogs(res.content);
      setTotalPages(res.totalPages);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load activity logs.').message);
    } finally {
      setLoading(false);
    }
  }, [search, actionFilter, page]);

  useEffect(() => {
    void load();
  }, [load]);

  // Theme switches with adminMode (staff = warm amber, admin = royal indigo)
  const theme = adminMode
    ? {
        mesh: 'bg-mesh-royal',
        blobA: 'bg-indigo-400/40',
        blobB: 'bg-brand-400/40',
        chipText: 'text-indigo-700',
        iconTile: 'bg-indigo-50 text-indigo-600',
        headerGrad: 'from-indigo-50 via-surface to-brand-50',
        rail: 'rail-left-brand',
      }
    : {
        mesh: 'bg-mesh-warm',
        blobA: 'bg-warn-400/40',
        blobB: 'bg-accent-400/40',
        chipText: 'text-warn-700',
        iconTile: 'bg-warn-50 text-warn-600',
        headerGrad: 'from-warn-50 via-surface to-accent-50',
        rail: 'rail-left-warn',
      };

  return (
    <DashboardLayout
      title={adminMode ? 'Application Audit Logs' : 'Activity History'}
      breadcrumb={adminMode ? 'Admin Console / Audit Logs' : 'Staff Workspace / Activity History'}
    >
      {/* ── Colored filter bar ─────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="relative overflow-hidden rounded-2xl border border-border p-4 shadow-soft"
      >
        <div aria-hidden="true" className={`absolute inset-0 ${theme.mesh}`} />
        <div aria-hidden="true" className="absolute inset-0 bg-grid opacity-30" />
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full blur-3xl animate-drift-blob ${theme.blobA}`}
        />

        <div className="relative flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative min-w-0 flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search audit logs"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(0);
              }}
              placeholder="Search reference, actor, or action details..."
              className="input pl-9"
            />
          </div>

          <div className="relative sm:w-56">
            <ListFilter
              className="pointer-events-none absolute left-3 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-ink-400"
              aria-hidden="true"
            />
            <select
              aria-label="Filter by action type"
              value={actionFilter}
              onChange={(e) => {
                setActionFilter(e.target.value);
                setPage(0);
              }}
              className="input appearance-none pl-9 pr-8 text-sm"
            >
              <option value="">All Actions</option>
              <option value="REPORT_CREATED">Report Created</option>
              <option value="ASSIGNED_STAFF">Staff Assigned</option>
              <option value="PRIORITY_UPDATED">Priority Updated</option>
              <option value="STATUS_CHANGED">Status Changed</option>
              <option value="CLARIFICATION_REQUESTED">Clarification Requested</option>
              <option value="RESIDENT_RESPONDED">Resident Responded</option>
              <option value="REPORT_RESOLVED">Report Resolved</option>
            </select>
          </div>
        </div>

        {(search || actionFilter) && (
          <div className="relative mt-3 flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1 rounded-full bg-white/80 px-2.5 py-1 font-semibold text-ink-700 backdrop-blur">
              <ScrollText className="h-3 w-3" aria-hidden="true" />
              Filters active
            </span>
            {search && (
              <span className="rounded-full bg-white/80 px-2.5 py-1 font-mono text-ink-600 backdrop-blur">
                "{search}"
              </span>
            )}
            {actionFilter && (
              <span className={`rounded-full bg-white/80 px-2.5 py-1 font-semibold backdrop-blur ${theme.chipText}`}>
                {actionFilter.replace(/_/g, ' ')}
              </span>
            )}
          </div>
        )}
      </motion.div>

      {error && <ErrorBanner message={error} onRetry={() => void load()} />}

      {loading ? (
        <TableSkeleton rows={6} />
      ) : logs.length === 0 ? (
        <EmptyState
          title="No activity logs found"
          description="Operational actions will be recorded here automatically."
        />
      ) : (
        <>
          {/* ── Mobile card list ─────────────────────── */}
          <div className="space-y-3 md:hidden">
            {logs.map((log, i) => (
              <motion.div
                key={log.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: i * 0.03 }}
                className="perspective-800"
              >
                <div
                  className={`card-3d relative overflow-hidden rounded-2xl border border-border bg-surface p-4 shadow-soft ${theme.rail}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <Link
                      to={`/reports/${log.reportId}`}
                      className="rounded-md bg-ink-900 px-2 py-0.5 font-mono text-xs font-semibold text-white transition-transform hover:-translate-y-0.5"
                    >
                      {log.reportReference}
                    </Link>
                    <span className="inline-flex items-center gap-1 text-xs text-ink-400 tabular-nums">
                      <Clock3 className="h-3 w-3" aria-hidden="true" />
                      {formatDateTime(log.createdAt)}
                    </span>
                  </div>
                  <p className="mt-3 text-sm font-semibold text-ink-900">{log.description}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded-md bg-ink-100 px-2 py-0.5 font-semibold text-ink-700">
                      {log.action.replace(/_/g, ' ')}
                    </span>
                    <span className="inline-flex items-center gap-1 text-ink-500">
                      <User className="h-3 w-3" aria-hidden="true" />
                      {log.performedByName}
                    </span>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>

          {/* ── Desktop table ─────────────────────────── */}
          <div className="hidden overflow-hidden rounded-2xl border border-border bg-surface shadow-card md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead
                  className={`border-b border-border bg-gradient-to-r ${theme.headerGrad} text-xs font-semibold uppercase tracking-wider text-ink-500`}
                >
                  <tr>
                    <th className="px-4 py-3.5">Timestamp</th>
                    <th className="px-4 py-3.5">Reference</th>
                    <th className="px-4 py-3.5">Action</th>
                    <th className="px-4 py-3.5">Performed By</th>
                    <th className="px-4 py-3.5">Description</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {logs.map((log, i) => (
                    <motion.tr
                      key={log.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ duration: 0.25, delay: i * 0.02 }}
                      className={`group transition-colors hover:bg-ink-50 ${theme.rail}`}
                    >
                      <td className="px-4 py-3.5 text-xs text-ink-500 whitespace-nowrap tabular-nums">
                        {formatDateTime(log.createdAt)}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <Link
                          to={`/reports/${log.reportId}`}
                          className="inline-block rounded-md bg-ink-900 px-2 py-0.5 font-mono text-xs font-semibold text-white transition-transform hover:-translate-y-0.5"
                        >
                          {log.reportReference}
                        </Link>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 rounded-full bg-ink-100 px-2.5 py-1 text-xs font-semibold text-ink-700">
                          <Activity className="h-3 w-3" aria-hidden="true" />
                          {log.action.replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-xs font-medium text-ink-700 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5">
                          <span className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold ${theme.iconTile}`}>
                            {log.performedByName?.slice(0, 1).toUpperCase() || '?'}
                          </span>
                          {log.performedByName}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-ink-600 text-pretty">
                        {log.description}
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
                Page <strong className="text-ink-900">{page + 1}</strong> of{' '}
                <strong className="text-ink-900">{totalPages}</strong>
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
              Page <strong className="text-ink-900">{page + 1}</strong> of{' '}
              <strong className="text-ink-900">{totalPages}</strong>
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