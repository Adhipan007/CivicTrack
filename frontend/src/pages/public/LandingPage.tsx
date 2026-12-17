import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Search,
  ShieldCheck,
  Clock,
  MessageSquare,
  ListChecks,
  Sparkles,
  MapPin,
} from 'lucide-react';
import { motion } from 'motion/react';
import { BrandMark } from '../../components/BrandMark';
import { ImageWithFallback } from '../../components/ImageWithFallback';
import { StatusBadge } from '../../components/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { PublicTrackResult, reportService } from '../../services/civicService';
import { extractApiError } from '../../services/api';
import { formatDate, getDashboardPathForRole } from '../../utils/format';

const SERVICE_STATS = [
  { Icon: ListChecks, value: '6', label: 'Municipal Issue Categories', tone: 'text-brand-600 bg-brand-50' },
  { Icon: Clock, value: '24 hr', label: 'Urgent Triage Target', tone: 'text-warn-600 bg-warn-50' },
  { Icon: ShieldCheck, value: '100%', label: 'Audited Action Timeline', tone: 'text-accent-600 bg-accent-50' },
  { Icon: MessageSquare, value: 'Direct', label: 'Staff & Resident Messaging', tone: 'text-brand-600 bg-brand-50' },
];

const WORKFLOW_STEPS = [
  {
    n: '01',
    title: 'Report & Photograph',
    body: 'Residents select a category, enter street location details, and attach inspection photos in under two minutes.',
  },
  {
    n: '02',
    title: 'Triage & Assignment',
    body: 'Public works coordinators review incoming queues, assign field owners, and set urgency priorities.',
  },
  {
    n: '03',
    title: 'Two-Way Clarification',
    body: 'Staff can request exact meter markings or access details directly inside the ticket thread with instant alerts.',
  },
  {
    n: '04',
    title: 'Verified Resolution',
    body: 'Completed repairs record resolution timestamps, field notes, and a permanent audit trail for administrators.',
  },
];

export function LandingPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [refInput, setRefInput] = useState('CT-2026-0001');
  const [trackLoading, setTrackLoading] = useState(false);
  const [trackError, setTrackError] = useState<string | null>(null);
  const [trackResult, setTrackResult] = useState<PublicTrackResult | null>(null);

  const handleQuickTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!refInput.trim()) {
      setTrackError('Please enter a report reference number (e.g. CT-2026-0001).');
      return;
    }
    setTrackLoading(true);
    setTrackError(null);
    try {
      const data = await reportService.trackByReference(refInput.trim());
      setTrackResult(data);
    } catch (err) {
      setTrackResult(null);
      setTrackError(extractApiError(err, 'Unable to locate report.').message);
    } finally {
      setTrackLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen overflow-x-clip bg-bg text-ink-900">
      {/* ── Header ─────────────────────────────────────────── */}
      <header className="sticky top-0 z-30 border-b border-border/70 bg-surface/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:gap-8 sm:px-6 sm:py-3.5 lg:px-8">
          <Link to="/" className="shrink-0 whitespace-nowrap">
            <BrandMark />
          </Link>

          <nav
            aria-label="Primary"
            className="hidden items-center gap-7 text-sm font-medium text-ink-500 md:flex"
          >
            <a href="#overview" className="whitespace-nowrap transition-colors hover:text-ink-900">
              Overview
            </a>
            <a href="#workflow" className="whitespace-nowrap transition-colors hover:text-ink-900">
              How It Works
            </a>
            <Link to="/track" className="whitespace-nowrap transition-colors hover:text-ink-900">
              Track Issue
            </Link>
            {user ? (
              <Link
                to={getDashboardPathForRole(user.role)}
                className="whitespace-nowrap transition-colors hover:text-ink-900"
              >
                Dashboard
              </Link>
            ) : (
              <Link to="/login" className="whitespace-nowrap transition-colors hover:text-ink-900">
                Sign In
              </Link>
            )}
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <Link
              to={user ? getDashboardPathForRole(user.role) : '/login'}
              className="btn btn-outline min-h-[44px] px-3 py-2 text-xs md:hidden whitespace-nowrap"
            >
              {user ? 'Workspace' : 'Sign In'}
            </Link>
            <button
              type="button"
              onClick={() => navigate(user ? '/resident/report-new' : '/register')}
              className="btn btn-primary min-h-[44px] px-3.5 py-2 text-xs sm:px-4 sm:text-sm whitespace-nowrap"
            >
              <span className="hidden sm:inline">Report Issue</span>
              <span className="sm:hidden">Report</span>
            </button>
          </div>
        </div>
      </header>

      <main>
        {/* ── Hero ──────────────────────────────────────────── */}
        <section id="overview" className="relative overflow-hidden border-b border-border">
          {/* Decorative background */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-radial-brand" />
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-grid opacity-40" />
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 right-1/4 h-72 w-72 rounded-full bg-brand-300/30 blur-3xl"
            animate={{ y: [0, 18, 0], opacity: [0.5, 0.8, 0.5] }}
            transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
          />
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 left-0 h-72 w-72 rounded-full bg-accent-300/30 blur-3xl"
            animate={{ y: [0, -16, 0], opacity: [0.4, 0.7, 0.4] }}
            transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
          />

          <div className="relative mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-24">
            <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-6">
                <motion.p
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4 }}
                  className="inline-flex items-center gap-2 rounded-full border border-brand-200/70 bg-brand-50/70 px-3 py-1 text-xs font-semibold text-brand-700"
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Municipal Public Works &amp; Resident Portal
                </motion.p>

                <motion.h1
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.08 }}
                  className="mt-4 font-display font-bold tracking-tight text-ink-900 text-balance"
                  style={{ fontSize: 'clamp(2.25rem, 4.4vw, 3.5rem)', lineHeight: 1.06 }}
                >
                  Report local issues and track every{' '}
                  <span className="gradient-text">repair to resolution.</span>
                </motion.h1>

                <motion.p
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.16 }}
                  className="mt-6 max-w-xl text-base leading-relaxed text-ink-500 text-pretty"
                >
                  CivicTrack connects neighborhood residents directly with municipal maintenance
                  crews. Submit geolocated photographs, receive verified status updates, and
                  respond to staff clarifications in one unified record.
                </motion.p>

                <motion.div
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.24 }}
                  className="mt-8 flex flex-wrap items-center gap-3 sm:gap-4"
                >
                  <Link
                    to={user ? getDashboardPathForRole(user.role) : '/register'}
                    className="btn btn-primary min-h-[48px] px-5 py-2.5 text-sm"
                  >
                    <span>{user ? 'Open My Workspace' : 'Submit an Issue'}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <Link to="/login" className="btn btn-outline min-h-[48px] px-5 py-2.5 text-sm">
                    <span>Sign In to Portal</span>
                  </Link>
                </motion.div>
              </div>

              {/* Hero visual */}
              <motion.div
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.2 }}
                className="relative lg:col-span-6"
              >
                <div className="relative overflow-hidden rounded-3xl border border-border bg-ink-100 shadow-lift">
                  <ImageWithFallback
                    src="/src/assets/images/hero_civic_street_1796896533732.jpg"
                    alt="Clean modern municipal boulevard with paved roadway, streetlights, and pedestrian walkways"
                    className="h-72 w-full sm:h-80 lg:h-[480px]"
                  />
                  {/* Gradient overlay */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink-950/50 via-transparent to-transparent"
                  />

                  {/* Floating live status card */}
                  <motion.div
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.5 }}
                    className="absolute bottom-4 left-4 right-4 flex items-center justify-between gap-3 rounded-2xl border border-white/15 bg-ink-950/70 px-4 py-3 backdrop-blur-md sm:bottom-5 sm:left-5 sm:right-auto sm:w-[340px]"
                  >
                    <div className="min-w-0">
                      <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-accent-300">
                        <span className="relative flex h-1.5 w-1.5">
                          <span className="absolute inset-0 rounded-full bg-accent-400 opacity-70 animate-ping" />
                          <span className="relative h-1.5 w-1.5 rounded-full bg-accent-400" />
                        </span>
                        Live
                      </p>
                      <p className="mt-1 truncate text-sm font-semibold text-white">
                        Road repair dispatched
                      </p>
                      <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-ink-300">
                        <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                        Main St &amp; 4th Ave
                      </p>
                    </div>
                    <StatusBadge status="IN_PROGRESS" />
                  </motion.div>
                </div>
              </motion.div>
            </div>

            {/* Service strip */}
            <div className="mt-14 grid grid-cols-2 gap-3 sm:mt-16 sm:grid-cols-4 sm:gap-4">
              {SERVICE_STATS.map((s, i) => {
                const Icon = s.Icon;
                return (
                  <motion.div
                    key={s.label}
                    initial={{ opacity: 0, y: 12 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: '-40px' }}
                    transition={{ duration: 0.4, delay: i * 0.06 }}
                    className="group rounded-2xl border border-border bg-surface/80 p-4 shadow-soft backdrop-blur-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-card"
                  >
                    <span
                      className={`inline-flex h-8 w-8 items-center justify-center rounded-lg ${s.tone}`}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <p className="mt-3 font-display text-2xl font-bold tracking-tight text-ink-900 tabular-nums">
                      {s.value}
                    </p>
                    <p className="mt-0.5 text-xs font-medium text-ink-500">{s.label}</p>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ── Workflow ──────────────────────────────────────── */}
        <section id="workflow" className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div className="max-w-2xl">
            <motion.h2
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.4 }}
              className="font-display text-2xl font-bold tracking-tight text-ink-900 text-balance sm:text-3xl"
            >
              End-to-end accountability from report submission to field sign-off
            </motion.h2>
            <motion.p
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.4, delay: 0.08 }}
              className="mt-3 text-base text-ink-500 text-pretty"
            >
              Every submission receives a permanent tracking reference number, SLA due date, and
              transparent activity history.
            </motion.p>
          </div>

          <div className="relative mt-12">
            {/* Connector line (desktop) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-0 right-0 top-8 hidden h-px bg-gradient-to-r from-transparent via-border to-transparent lg:block"
            />
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {WORKFLOW_STEPS.map((step, i) => (
                <motion.div
                  key={step.n}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: '-60px' }}
                  transition={{ duration: 0.45, delay: i * 0.08 }}
                  className="group relative rounded-2xl border border-border bg-surface p-6 shadow-soft transition-all duration-300 hover:-translate-y-1 hover:border-brand-200 hover:shadow-card"
                >
                  <div className="flex items-center gap-3">
                    <span className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-600 font-display text-sm font-bold text-white shadow-glow">
                      {step.n}
                    </span>
                    <span
                      aria-hidden="true"
                      className="h-px flex-1 bg-gradient-to-r from-brand-200 to-transparent"
                    />
                  </div>
                  <h3 className="mt-4 font-display text-base font-semibold tracking-tight text-ink-900">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-500 text-pretty">
                    {step.body}
                  </p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Field Operations ──────────────────────────────── */}
        <section className="relative border-y border-border bg-surface">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <motion.h2
                  initial={{ opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: '-60px' }}
                  transition={{ duration: 0.4 }}
                  className="font-display text-2xl font-bold tracking-tight text-ink-900 sm:text-3xl"
                >
                  Recent Municipal Operations
                </motion.h2>
                <p className="mt-2 text-sm text-ink-500">
                  Documented public works dispatches tracked through CivicTrack.
                </p>
              </div>
              <Link
                to="/track"
                className="group inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 transition-colors hover:text-brand-800 whitespace-nowrap"
              >
                Open full issue tracker
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
              </Link>
            </div>

            <div className="mt-10 grid gap-6 md:grid-cols-2">
              {/* Card 1 */}
              <motion.article
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-60px' }}
                transition={{ duration: 0.5 }}
                className="group overflow-hidden rounded-3xl border border-border bg-surface shadow-soft transition-all duration-300 hover:-translate-y-1 hover:border-brand-200 hover:shadow-lift"
              >
                <div className="overflow-hidden">
                  <ImageWithFallback
                    src="/src/assets/images/issue_road_repair_1796896533311.jpg"
                    alt="Municipal public works crew inspecting asphalt repair zone at Main St and 4th Ave"
                    className="aspect-[4/3] w-full transition-transform duration-700 group-hover:scale-105"
                  />
                </div>
                <div className="p-6">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-ink-500">
                    <span className="rounded-md bg-ink-100 px-2 py-0.5 font-mono font-semibold text-ink-800">
                      CT-2026-0001
                    </span>
                    <span className="rounded-md bg-brand-50 px-2 py-0.5 font-medium text-brand-700">
                      Road &amp; Pavement Damage
                    </span>
                    <span className="inline-flex items-center gap-1 text-ink-500">
                      <MapPin className="h-3 w-3" aria-hidden="true" />
                      Main St &amp; 4th Ave
                    </span>
                  </div>
                  <h3 className="mt-3 font-display text-lg font-semibold tracking-tight text-ink-900">
                    Westbound asphalt safety patching and lane inspection
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-500 text-pretty">
                    Dispatched within 24 hours of resident photo submission; temporary cones placed
                    ahead of permanent hot-mix infill.
                  </p>
                </div>
              </motion.article>

              {/* Card 2 */}
              <motion.article
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-60px' }}
                transition={{ duration: 0.5, delay: 0.1 }}
                className="group overflow-hidden rounded-3xl border border-border bg-surface shadow-soft transition-all duration-300 hover:-translate-y-1 hover:border-brand-200 hover:shadow-lift"
              >
                <div className="overflow-hidden">
                  <ImageWithFallback
                    src="/src/assets/images/issue_streetlight_park_1796896532925.jpg"
                    alt="Illuminated neighborhood pedestrian trail after municipal LED streetlight repair"
                    className="aspect-[4/3] w-full transition-transform duration-700 group-hover:scale-105"
                  />
                </div>
                <div className="p-6">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-ink-500">
                    <span className="rounded-md bg-ink-100 px-2 py-0.5 font-mono font-semibold text-ink-800">
                      CT-2026-0002
                    </span>
                    <span className="rounded-md bg-accent-50 px-2 py-0.5 font-medium text-accent-700">
                      Streetlights &amp; Signals
                    </span>
                    <span className="inline-flex items-center gap-1 text-ink-500">
                      <MapPin className="h-3 w-3" aria-hidden="true" />
                      Cedar Creek Trail
                    </span>
                  </div>
                  <h3 className="mt-3 font-display text-lg font-semibold tracking-tight text-ink-900">
                    Trail lighting restoration along Cedar Creek North Entrance
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-500 text-pretty">
                    Electrical crew replaced failed photocell relay and dual LED drivers on poles
                    #14 and #15, restoring evening visibility.
                  </p>
                </div>
              </motion.article>
            </div>
          </div>
        </section>

        {/* ── Quick tracker ─────────────────────────────────── */}
        <section className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.5 }}
            className="relative overflow-hidden rounded-3xl border border-border bg-surface p-6 shadow-card sm:p-8"
          >
            {/* Decorative corner */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-brand-200/40 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-accent-200/30 blur-3xl"
            />

            <div className="relative grid gap-8 lg:grid-cols-12 lg:items-start">
              <div className="lg:col-span-5">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-brand-700">
                  <Search className="h-3 w-3" aria-hidden="true" />
                  Quick lookup
                </span>
                <h2 className="mt-3 font-display text-2xl font-bold tracking-tight text-ink-900">
                  Check an existing report status
                </h2>
                <p className="mt-2 text-sm text-ink-500 text-pretty">
                  Enter any CivicTrack reference number to inspect live municipal progress and
                  activity updates.
                </p>
                <form onSubmit={handleQuickTrack} className="mt-5 flex flex-col gap-3 sm:flex-row">
                  <label htmlFor="landing-track-input" className="sr-only">
                    Report reference number
                  </label>
                  <input
                    id="landing-track-input"
                    type="text"
                    value={refInput}
                    onChange={(e) => setRefInput(e.target.value)}
                    placeholder="CT-2026-0001"
                    className="input flex-1 font-mono"
                  />
                  <button
                    type="submit"
                    disabled={trackLoading}
                    className="btn btn-primary min-h-[44px] px-4 py-2 text-sm whitespace-nowrap shrink-0"
                  >
                    <Search className="h-4 w-4" aria-hidden="true" />
                    <span>{trackLoading ? 'Looking up...' : 'Track'}</span>
                  </button>
                </form>
                {trackError && (
                  <p role="alert" className="mt-3 text-sm font-medium text-danger-700">
                    {trackError}
                  </p>
                )}
              </div>

              <div className="lg:col-span-7">
                {trackResult ? (
                  <div className="animate-fade-up rounded-2xl border border-border bg-gradient-to-b from-ink-50/60 to-surface p-5 shadow-soft">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <span className="rounded-md bg-ink-900 px-2 py-0.5 font-mono text-xs font-semibold text-white">
                          {trackResult.referenceNumber}
                        </span>
                        <span className="text-xs text-ink-500">{trackResult.categoryName}</span>
                      </div>
                      <StatusBadge status={trackResult.status} />
                    </div>
                    <h3 className="mt-3 font-display text-base font-semibold tracking-tight text-ink-900">
                      {trackResult.title}
                    </h3>
                    <p className="mt-1 text-xs text-ink-500">
                      Location: {trackResult.location} · Submitted {formatDate(trackResult.createdAt)}
                      {trackResult.assignedStaffName
                        ? ` · Assigned to ${trackResult.assignedStaffName}`
                        : ''}
                    </p>
                    {trackResult.history.length > 0 && (
                      <div className="mt-4 space-y-2.5 border-t border-border pt-3">
                        {trackResult.history.slice(0, 3).map((item, i) => (
                          <div
                            key={item.id}
                            className="flex items-start gap-2.5 text-xs text-ink-600 animate-fade-up"
                            style={{ animationDelay: `${i * 60}ms` }}
                          >
                            <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-accent-100 text-accent-700">
                              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                            </span>
                            <span>
                              <strong className="font-semibold text-ink-800">
                                {item.description}
                              </strong>{' '}
                              <span className="text-ink-400">
                                ({formatDate(item.createdAt)})
                              </span>
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex flex-col items-start gap-2 rounded-2xl border border-dashed border-ink-200 bg-ink-50/60 p-6 text-sm text-ink-500">
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white text-ink-400 shadow-soft">
                      <Search className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <p>
                      Try looking up{' '}
                      <span className="font-mono font-semibold text-ink-900">CT-2026-0001</span>{' '}
                      or{' '}
                      <span className="font-mono font-semibold text-ink-900">CT-2026-0002</span>{' '}
                      to preview live municipal tracking details from the database.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </section>
      </main>

      {/* ── Footer ─────────────────────────────────────────── */}
      <footer className="border-t border-border bg-surface">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-8 text-xs text-ink-500 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <span className="font-display font-bold text-ink-900">CivicTrack</span>
            <span aria-hidden="true" className="text-ink-300">
              ·
            </span>
            <span>Community Issue Reporting &amp; Resolution Platform</span>
          </div>
          <div className="flex items-center gap-6">
            <Link to="/track" className="transition-colors hover:text-ink-900">
              Track Issue
            </Link>
            <Link to="/login" className="transition-colors hover:text-ink-900">
              Sign In
            </Link>
            <Link to="/register" className="transition-colors hover:text-ink-900">
              Resident Registration
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}