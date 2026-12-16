import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Search } from 'lucide-react';
import { BrandMark } from '../../components/BrandMark';
import { ErrorBanner } from '../../components/FeedbackStates';
import { OverdueFlag, PriorityBadge, StatusBadge } from '../../components/StatusBadge';
import { PublicTrackResult, reportService } from '../../services/civicService';
import { extractApiError } from '../../services/api';
import { formatDate, formatDateTime, getDashboardPathForRole } from '../../utils/format';
import { useAuth } from '../../context/AuthContext';

export function TrackPublicPage() {
  const { user } = useAuth();
  const [referenceNumber, setReferenceNumber] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PublicTrackResult | null>(null);

  const lookup = async (ref: string) => {
    const clean = ref.trim();
    if (!clean) {
      setError('Enter a reference number such as CT-2026-0001.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await reportService.trackByReference(clean);
      setResult(data);
    } catch (err) {
      setResult(null);
      setError(extractApiError(err, 'Report not found.').message);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void lookup(referenceNumber);
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
          <Link to="/" className="whitespace-nowrap shrink-0">
            <BrandMark />
          </Link>
            <div className="flex items-center gap-3 sm:gap-4 text-sm font-medium">
              <Link to="/" className="inline-flex min-h-[44px] items-center px-1 text-slate-600 hover:text-slate-900 whitespace-nowrap">
                Home
              </Link>
              {user ? (
                <Link
                  to={getDashboardPathForRole(user.role)}
                  className="inline-flex min-h-[44px] items-center rounded-md bg-blue-700 px-4 py-2 text-white hover:bg-blue-800 whitespace-nowrap"
                >
                  Dashboard
                </Link>
              ) : (
                <Link
                  to="/login"
                  className="inline-flex min-h-[44px] items-center rounded-md bg-blue-700 px-4 py-2 text-white hover:bg-blue-800 whitespace-nowrap"
                >
                  Sign In
                </Link>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-4xl px-4 py-8 sm:py-12 sm:px-6">
          <div className="rounded-lg border border-slate-200 bg-white p-5 sm:p-8">
            <h1 className="font-display text-2xl font-bold text-slate-900">
              Track Community Issue Progress
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              Look up any municipal issue using its CivicTrack reference number.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-3 sm:flex-row">
              <label htmlFor="public-track-ref" className="sr-only">
                Reference Number
              </label>
              <input
                id="public-track-ref"
                type="text"
                value={referenceNumber}
                onChange={(e) => setReferenceNumber(e.target.value)}
                placeholder="Enter reference (e.g. CT-2026-0001)"
                className="min-h-[44px] flex-1 rounded-md border border-slate-300 px-4 py-2.5 text-sm font-mono text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
              <button
                type="submit"
                disabled={loading}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md bg-blue-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60 whitespace-nowrap"
              >
                <Search className="h-4 w-4" aria-hidden="true" />
                <span>{loading ? 'Searching...' : 'Track Issue'}</span>
              </button>
            </form>

          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span>Sample references:</span>
            {['CT-2026-0001', 'CT-2026-0002', 'CT-2026-0003'].map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => {
                  setReferenceNumber(sample);
                  void lookup(sample);
                }}
                className="font-mono font-medium text-blue-700 hover:underline"
              >
                {sample}
              </button>
            ))}
          </div>

          {error && (
            <div className="mt-6">
              <ErrorBanner message={error} />
            </div>
          )}

          {result && (
            <div className="mt-8 border-t border-slate-200 pt-6 space-y-6">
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
                  <h2 className="mt-2 font-display text-xl font-semibold text-slate-900">
                    {result.title}
                  </h2>
                  <p className="mt-1 text-sm text-slate-600">{result.location}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={result.status} />
                  <PriorityBadge priority={result.priority} />
                  {result.overdue && <OverdueFlag />}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 rounded-md border border-slate-200 bg-slate-50 p-4 sm:grid-cols-3 text-sm">
                <div>
                  <p className="text-xs text-slate-500">Assigned Staff</p>
                  <p className="mt-0.5 font-medium text-slate-900">
                    {result.assignedStaffName || 'Pending assignment'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Target Due Date</p>
                  <p className="mt-0.5 font-medium text-slate-900 tabular-nums">
                    {formatDate(result.dueDate)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Resolved Date</p>
                  <p className="mt-0.5 font-medium text-slate-900 tabular-nums">
                    {formatDate(result.resolvedAt)}
                  </p>
                </div>
              </div>

              <div>
                <h3 className="font-display text-sm font-semibold text-slate-900">
                  Activity Timeline
                </h3>
                <ol className="mt-3 divide-y divide-slate-200 rounded-md border border-slate-200 bg-white">
                  {result.history.map((log) => (
                    <li key={log.id} className="flex flex-col gap-1.5 px-4 py-3 text-sm sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                      <div className="flex items-start gap-2.5">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" aria-hidden="true" />
                        <div>
                          <p className="font-medium text-slate-900">{log.description}</p>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {log.performedByName || 'Municipal System'}
                          </p>
                        </div>
                      </div>
                      <span className="pl-6 sm:pl-0 text-xs text-slate-500 whitespace-nowrap tabular-nums">
                        {formatDateTime(log.createdAt)}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
