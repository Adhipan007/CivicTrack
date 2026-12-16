import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Search } from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { ErrorBanner } from '../../components/FeedbackStates';
import { OverdueFlag, PriorityBadge, StatusBadge } from '../../components/StatusBadge';
import { ReportDTO } from '../../shared/civicDomain';
import { PublicTrackResult, reportService } from '../../services/civicService';
import { extractApiError } from '../../services/api';
import { formatDate, formatDateTime } from '../../utils/format';

export function TrackIssuePage() {
  const [refNumber, setRefNumber] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PublicTrackResult | null>(null);
  const [myRecent, setMyRecent] = useState<ReportDTO[]>([]);

  useEffect(() => {
    reportService
      .listMy({ size: 5 })
      .then((res) => setMyRecent(res.content))
      .catch(() => {});
  }, []);

  const runLookup = async (ref: string) => {
    const trimmed = ref.trim();
    if (!trimmed) {
      setError('Enter a reference number to look up.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await reportService.trackByReference(trimmed);
      setResult(data);
    } catch (err) {
      setResult(null);
      setError(extractApiError(err, 'No issue found for that reference number.').message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout title="Track Issue" breadcrumb="Resident Portal / Track Issue">
      <div className="rounded-lg border border-slate-200 bg-white p-6">
        <h2 className="font-display text-base font-semibold text-slate-900">
          Lookup by Reference Number
        </h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runLookup(refNumber);
          }}
          className="mt-4 flex flex-col gap-3 sm:flex-row"
        >
          <label htmlFor="resident-track-input" className="sr-only">
            Reference Number
          </label>
          <input
            id="resident-track-input"
            type="text"
            value={refNumber}
            onChange={(e) => setRefNumber(e.target.value)}
            placeholder="e.g. CT-2026-0001"
            className="min-h-[44px] flex-1 rounded-md border border-slate-300 px-3.5 py-2 text-sm font-mono text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md bg-blue-700 px-5 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60 whitespace-nowrap"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            <span>{loading ? 'Checking...' : 'Track Status'}</span>
          </button>
        </form>

        {myRecent.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span>Your recent references:</span>
            {myRecent.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => {
                  setRefNumber(r.referenceNumber);
                  void runLookup(r.referenceNumber);
                }}
                className="min-h-[36px] px-1.5 font-mono font-medium text-blue-700 hover:underline"
              >
                {r.referenceNumber}
              </button>
            ))}
          </div>
        )}
      </div>

      {error && <ErrorBanner message={error} />}

      {result && (
        <div className="rounded-lg border border-slate-200 bg-white p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span className="font-mono font-semibold text-slate-900">
                  {result.referenceNumber}
                </span>
                <span aria-hidden="true">·</span>
                <span>{result.categoryName}</span>
                <span aria-hidden="true">·</span>
                <span>Submitted {formatDate(result.createdAt)}</span>
              </div>
              <h3 className="mt-1.5 font-display text-lg font-semibold text-slate-900">
                {result.title}
              </h3>
              <p className="mt-1 text-sm text-slate-600">{result.location}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={result.status} />
              <PriorityBadge priority={result.priority} />
              {result.overdue && <OverdueFlag />}
            </div>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-t border-slate-200 pt-4 text-xs text-slate-600">
            <span>
              Assigned Staff: <strong className="text-slate-900">{result.assignedStaffName || 'Unassigned'}</strong>
            </span>
            <Link to={`/reports/${result.id}`} className="font-medium text-blue-700 hover:underline">
              Open Full Report &amp; Comments →
            </Link>
          </div>

          <ol className="divide-y divide-slate-200 rounded-md border border-slate-200">
            {result.history.map((item) => (
              <li key={item.id} className="flex flex-col gap-1.5 px-4 py-3 text-sm sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" aria-hidden="true" />
                  <div>
                    <p className="font-medium text-slate-900">{item.description}</p>
                    <p className="text-xs text-slate-500">{item.performedByName || 'System'}</p>
                  </div>
                </div>
                <span className="pl-6 sm:pl-0 text-xs text-slate-500 whitespace-nowrap tabular-nums">
                  {formatDateTime(item.createdAt)}
                </span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </DashboardLayout>
  );
}
