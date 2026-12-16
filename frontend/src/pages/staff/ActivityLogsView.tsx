import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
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

  return (
    <DashboardLayout
      title={adminMode ? 'Application Audit Logs' : 'Activity History'}
      breadcrumb={adminMode ? 'Admin Console / Audit Logs' : 'Staff Workspace / Activity History'}
    >
      <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-4 sm:flex-row sm:items-center">
        <div className="relative flex-1 min-w-0">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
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
            className="min-h-[44px] w-full rounded-md border border-slate-300 py-2 pl-9 pr-3 text-sm"
          />
        </div>
        <select
          aria-label="Filter by action type"
          value={actionFilter}
          onChange={(e) => {
            setActionFilter(e.target.value);
            setPage(0);
          }}
          className="min-h-[44px] w-full sm:w-auto rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700"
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

      {error && <ErrorBanner message={error} onRetry={() => void load()} />}

      {loading ? (
        <TableSkeleton rows={6} />
      ) : logs.length === 0 ? (
        <EmptyState
          title="No activity logs found"
          description="Operational actions will be recorded here automatically."
        />
      ) : (
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          {/* Mobile card list */}
          <div className="divide-y divide-slate-200 md:hidden">
            {logs.map((log) => (
              <div key={log.id} className="p-4 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Link
                    to={`/reports/${log.reportId}`}
                    className="font-mono text-xs font-semibold text-blue-700 hover:underline"
                  >
                    {log.reportReference}
                  </Link>
                  <span className="text-xs text-slate-500 tabular-nums">
                    {formatDateTime(log.createdAt)}
                  </span>
                </div>
                <p className="text-sm font-medium text-slate-900">{log.description}</p>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                  <span className="font-medium text-slate-700">{log.action.replace(/_/g, ' ')}</span>
                  <span>·</span>
                  <span>{log.performedByName}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                <tr>
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-4 py-3">Reference</th>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Performed By</th>
                  <th className="px-4 py-3">Description</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap tabular-nums">
                      {formatDateTime(log.createdAt)}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs font-semibold whitespace-nowrap">
                      <Link to={`/reports/${log.reportId}`} className="text-blue-700 hover:underline">
                        {log.reportReference}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-slate-700 whitespace-nowrap">
                      {log.action.replace(/_/g, ' ')}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700 whitespace-nowrap">
                      {log.performedByName}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">{log.description}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-2 border-t border-slate-200 px-4 py-3 text-xs text-slate-600">
            <button
              type="button"
              disabled={page === 0}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              className="min-h-[44px] rounded border border-slate-300 px-3.5 py-2 disabled:opacity-50"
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
              className="min-h-[44px] rounded border border-slate-300 px-3.5 py-2 disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
