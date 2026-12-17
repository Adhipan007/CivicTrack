import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Search,
  MapPin,
  User,
  ArrowRight,
  Clock3,
  Sparkles,
  FileSearch,
  CalendarDays,
} from 'lucide-react';
import { motion } from 'motion/react';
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
      {/* ── Hero search card ─────────────────────────────── */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="relative overflow-hidden rounded-3xl border border-border p-5 shadow-card sm:p-6"
      >
        <div aria-hidden="true" className="absolute inset-0 bg-mesh-royal" />
        <div aria-hidden="true" className="absolute inset-0 bg-grid opacity-30" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-indigo-400/40 blur-3xl animate-drift-blob"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-16 -left-12 h-56 w-56 rounded-full bg-brand-400/40 blur-3xl animate-drift-blob"
          style={{ animationDelay: '3s' }}
        />

        <div className="relative">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/80 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-indigo-700 backdrop-blur">
            <FileSearch className="h-3 w-3" aria-hidden="true" />
            Reference lookup
          </span>
          <h2 className="mt-2 font-display text-xl font-bold tracking-tight text-ink-900 sm:text-2xl">
            Lookup by Reference Number
          </h2>
          <p className="mt-1 max-w-lg text-sm text-ink-600 text-pretty">
            Enter any CivicTrack reference to see live progress and the full activity timeline.
          </p>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void runLookup(refNumber);
            }}
            className="mt-5 flex flex-col gap-3 sm:flex-row"
          >
            <label htmlFor="resident-track-input" className="sr-only">
              Reference Number
            </label>
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400"
                aria-hidden="true"
              />
              <input
                id="resident-track-input"
                type="text"
                value={refNumber}
                onChange={(e) => setRefNumber(e.target.value)}
                placeholder="e.g. CT-2026-0001"
                className="input pl-9 font-mono"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary min-h-[44px] px-5 py-2 text-sm whitespace-nowrap"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
              <span>{loading ? 'Checking...' : 'Track Status'}</span>
            </button>
          </form>

          {myRecent.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
              <span className="text-ink-500">Your recent references:</span>
              {myRecent.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => {
                    setRefNumber(r.referenceNumber);
                    void runLookup(r.referenceNumber);
                  }}
                  className="min-h-[36px] rounded-md bg-white/80 px-2 py-1 font-mono text-[11px] font-semibold text-indigo-700 backdrop-blur transition-all hover:-translate-y-0.5 hover:bg-white hover:shadow-soft"
                >
                  {r.referenceNumber}
                </button>
              ))}
            </div>
          )}
        </div>
      </motion.section>

      {error && <ErrorBanner message={error} />}

      {/* ── Result card ──────────────────────────────────── */}
      {result && (
        <motion.section
          key={result.referenceNumber}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="perspective-1200"
        >
          <div className="card-3d relative overflow-hidden rounded-3xl border border-border bg-surface shadow-card">
            {/* Top accent */}
            <div
              aria-hidden="true"
              className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-brand-500 via-accent-500 to-brand-500"
            />

            <div className="p-5 sm:p-7">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded-md bg-ink-900 px-2 py-0.5 font-mono font-semibold text-white">
                      {result.referenceNumber}
                    </span>
                    <span className="rounded-md bg-ink-100 px-2 py-0.5 font-medium text-ink-700">
                      {result.categoryName}
                    </span>
                    <span className="inline-flex items-center gap-1 text-ink-500">
                      <CalendarDays className="h-3 w-3" aria-hidden="true" />
                      Submitted {formatDate(result.createdAt)}
                    </span>
                  </div>
                  <h3 className="mt-3 font-display text-xl font-bold tracking-tight text-ink-900 sm:text-2xl">
                    {result.title}
                  </h3>
                  <p className="mt-1.5 inline-flex items-center gap-1.5 text-sm text-ink-500">
                    <MapPin className="h-4 w-4 shrink-0 text-ink-400" aria-hidden="true" />
                    {result.location}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={result.status} />
                  <PriorityBadge priority={result.priority} />
                  {result.overdue && <OverdueFlag />}
                </div>
              </div>

              {/* Info row + link */}
              <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-border bg-gradient-to-r from-brand-50/70 via-surface to-accent-50/60 px-4 py-3 text-xs sm:flex-row sm:items-center sm:justify-between">
                <span className="inline-flex items-center gap-2 text-ink-600">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white text-brand-600 shadow-soft">
                    <User className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                  Assigned Staff:{' '}
                  <strong className="text-ink-900">
                    {result.assignedStaffName || 'Unassigned'}
                  </strong>
                </span>
                <Link
                  to={`/reports/${result.id}`}
                  className="group inline-flex items-center gap-1.5 font-semibold text-brand-700 transition-colors hover:text-brand-800"
                >
                  Open Full Report &amp; Comments
                  <ArrowRight
                    className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </Link>
              </div>

              {/* Timeline */}
              <div className="mt-6">
                <div className="flex items-center justify-between">
                  <h4 className="font-display text-sm font-semibold tracking-tight text-ink-900">
                    Activity Timeline
                  </h4>
                  <span className="inline-flex items-center gap-1 text-xs text-ink-400 tabular-nums">
                    <Sparkles className="h-3 w-3" aria-hidden="true" />
                    {result.history.length}{' '}
                    {result.history.length === 1 ? 'entry' : 'entries'}
                  </span>
                </div>

                <ol className="relative mt-4">
                  <span
                    aria-hidden="true"
                    className="absolute left-[11px] top-1 bottom-1 w-px bg-gradient-to-b from-brand-200 via-border to-transparent"
                  />
                  <div className="space-y-5">
                    {result.history.map((item, i) => (
                      <motion.li
                        key={item.id}
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.3, delay: i * 0.04 }}
                        className="relative flex gap-4 pl-1"
                      >
                        <span className="relative z-10 mt-0.5 flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full border-2 border-brand-100 bg-surface shadow-soft">
                          <CheckCircle2 className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
                        </span>
                        <div className="flex min-w-0 flex-1 flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-ink-900 text-pretty">
                              {item.description}
                            </p>
                            <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-ink-500">
                              <Clock3 className="h-3 w-3" aria-hidden="true" />
                              {item.performedByName || 'System'}
                            </p>
                          </div>
                          <span className="shrink-0 whitespace-nowrap text-xs text-ink-400 tabular-nums">
                            {formatDateTime(item.createdAt)}
                          </span>
                        </div>
                      </motion.li>
                    ))}
                  </div>
                </ol>
              </div>
            </div>
          </div>
        </motion.section>
      )}
    </DashboardLayout>
  );
}