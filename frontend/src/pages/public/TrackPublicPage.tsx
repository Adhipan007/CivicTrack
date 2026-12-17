import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Search, MapPin, User, CalendarDays, Flag, FileText, Sparkles } from 'lucide-react';
import { motion } from 'motion/react';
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
    <div className="relative min-h-screen overflow-x-clip bg-bg text-ink-900">
      {/* ── Header ─────────────────────────────────────────── */}
      <header className="sticky top-0 z-30 border-b border-border/70 bg-surface/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
          <Link to="/" className="shrink-0 whitespace-nowrap">
            <BrandMark />
          </Link>
          <div className="flex items-center gap-3 text-sm font-medium sm:gap-4">
            <Link
              to="/"
              className="inline-flex min-h-[44px] items-center px-2 text-ink-500 transition-colors hover:text-ink-900 whitespace-nowrap"
            >
              Home
            </Link>
            {user ? (
              <Link
                to={getDashboardPathForRole(user.role)}
                className="btn btn-primary min-h-[44px] px-4 py-2 text-sm whitespace-nowrap"
              >
                Dashboard
              </Link>
            ) : (
              <Link
                to="/login"
                className="btn btn-primary min-h-[44px] px-4 py-2 text-sm whitespace-nowrap"
              >
                Sign In
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="relative mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
        {/* Background decoration */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[480px] bg-radial-brand"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[480px] bg-grid opacity-30"
        />

        {/* ── Search card ───────────────────────────────────── */}
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="relative overflow-hidden rounded-3xl border border-border bg-surface p-5 shadow-card sm:p-8"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-brand-200/40 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-20 -left-20 h-56 w-56 rounded-full bg-accent-200/30 blur-3xl"
          />

          <div className="relative">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-brand-700">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              Public issue tracker
            </span>
            <h1 className="mt-3 font-display text-2xl font-bold tracking-tight text-ink-900 sm:text-3xl">
              Track Community Issue Progress
            </h1>
            <p className="mt-2 text-sm text-ink-500 text-pretty">
              Look up any municipal issue using its CivicTrack reference number.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-3 sm:flex-row">
              <label htmlFor="public-track-ref" className="sr-only">
                Reference Number
              </label>
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400"
                  aria-hidden="true"
                />
                <input
                  id="public-track-ref"
                  type="text"
                  value={referenceNumber}
                  onChange={(e) => setReferenceNumber(e.target.value)}
                  placeholder="Enter reference (e.g. CT-2026-0001)"
                  className="input pl-9 font-mono"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="btn btn-primary min-h-[44px] px-5 py-2.5 text-sm whitespace-nowrap"
              >
                <Search className="h-4 w-4" aria-hidden="true" />
                <span>{loading ? 'Searching...' : 'Track Issue'}</span>
              </button>
            </form>

            <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
              <span className="text-ink-400">Sample references:</span>
              {['CT-2026-0001', 'CT-2026-0002', 'CT-2026-0003'].map((sample) => (
                <button
                  key={sample}
                  type="button"
                  onClick={() => {
                    setReferenceNumber(sample);
                    void lookup(sample);
                  }}
                  className="rounded-md bg-ink-100 px-2 py-1 font-mono text-[11px] font-semibold text-ink-700 transition-all hover:-translate-y-0.5 hover:bg-brand-100 hover:text-brand-700"
                >
                  {sample}
                </button>
              ))}
            </div>
          </div>
        </motion.section>

        {/* ── Error ─────────────────────────────────────────── */}
        {error && (
          <div className="mt-6">
            <ErrorBanner message={error} />
          </div>
        )}

        {/* ── Result ────────────────────────────────────────── */}
        {result && (
          <motion.section
            key={result.referenceNumber}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="relative mt-6 overflow-hidden rounded-3xl border border-border bg-surface shadow-card"
          >
            {/* Top accent strip */}
            <div
              aria-hidden="true"
              className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-brand-500 via-accent-500 to-brand-500"
            />

            <div className="p-5 sm:p-7">
              {/* Header block */}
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
                  <h2 className="mt-3 font-display text-xl font-bold tracking-tight text-ink-900 sm:text-2xl">
                    {result.title}
                  </h2>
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

              {/* Info grid */}
              <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="group rounded-2xl border border-border bg-gradient-to-b from-ink-50/60 to-surface p-4 transition-colors hover:border-brand-200">
                  <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-ink-400">
                    <User className="h-3.5 w-3.5" aria-hidden="true" />
                    Assigned Staff
                  </div>
                  <p className="mt-1.5 text-sm font-semibold text-ink-900">
                    {result.assignedStaffName || 'Pending assignment'}
                  </p>
                </div>
                <div className="group rounded-2xl border border-border bg-gradient-to-b from-ink-50/60 to-surface p-4 transition-colors hover:border-brand-200">
                  <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-ink-400">
                    <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                    Target Due Date
                  </div>
                  <p className="mt-1.5 text-sm font-semibold text-ink-900 tabular-nums">
                    {formatDate(result.dueDate)}
                  </p>
                </div>
                <div className="group rounded-2xl border border-border bg-gradient-to-b from-ink-50/60 to-surface p-4 transition-colors hover:border-brand-200">
                  <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-ink-400">
                    <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                    Resolved Date
                  </div>
                  <p className="mt-1.5 text-sm font-semibold text-ink-900 tabular-nums">
                    {formatDate(result.resolvedAt)}
                  </p>
                </div>
              </div>

              {/* Timeline */}
              <div className="mt-8">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-sm font-semibold tracking-tight text-ink-900">
                    Activity Timeline
                  </h3>
                  <span className="text-xs text-ink-400 tabular-nums">
                    {result.history.length}{' '}
                    {result.history.length === 1 ? 'entry' : 'entries'}
                  </span>
                </div>

                <ol className="relative mt-4">
                  {/* Vertical line */}
                  <span
                    aria-hidden="true"
                    className="absolute left-[11px] top-1 bottom-1 w-px bg-gradient-to-b from-brand-200 via-border to-transparent"
                  />
                  <div className="space-y-5">
                    {result.history.map((log, i) => (
                      <motion.li
                        key={log.id}
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.3, delay: i * 0.04 }}
                        className="relative flex gap-4 pl-1"
                      >
                        {/* Node */}
                        <span className="relative z-10 mt-0.5 flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full border-2 border-brand-100 bg-surface shadow-soft">
                          <CheckCircle2 className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
                        </span>
                        {/* Body */}
                        <div className="flex min-w-0 flex-1 flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-ink-900 text-pretty">
                              {log.description}
                            </p>
                            <p className="mt-0.5 text-xs text-ink-500">
                              {log.performedByName || 'Municipal System'}
                            </p>
                          </div>
                          <span className="shrink-0 whitespace-nowrap text-xs text-ink-400 tabular-nums">
                            {formatDateTime(log.createdAt)}
                          </span>
                        </div>
                      </motion.li>
                    ))}
                  </div>
                </ol>
              </div>
            </div>
          </motion.section>
        )}
      </main>
    </div>
  );
}