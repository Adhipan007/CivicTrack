import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Search } from 'lucide-react';
import { BrandMark } from '../../components/BrandMark';
import { ImageWithFallback } from '../../components/ImageWithFallback';
import { StatusBadge } from '../../components/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { PublicTrackResult, reportService } from '../../services/civicService';
import { extractApiError } from '../../services/api';
import { formatDate, getDashboardPathForRole } from '../../utils/format';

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
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 sm:gap-8 px-4 py-3 sm:py-3.5 sm:px-6 lg:px-8">
          <Link to="/" className="whitespace-nowrap shrink-0">
            <BrandMark />
          </Link>

          <nav aria-label="Primary" className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a href="#overview" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              Overview
            </a>
            <a href="#workflow" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              How It Works
            </a>
            <Link to="/track" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              Track Issue
            </Link>
            {user ? (
              <Link
                to={getDashboardPathForRole(user.role)}
                className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
              >
                Dashboard
              </Link>
            ) : (
              <Link to="/login" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
                Sign In
              </Link>
            )}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              to={user ? getDashboardPathForRole(user.role) : '/login'}
              className="md:hidden inline-flex min-h-[44px] items-center rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              {user ? 'Workspace' : 'Sign In'}
            </Link>
            <button
              type="button"
              onClick={() => navigate(user ? '/resident/report-new' : '/register')}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-blue-700 px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-medium text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
            >
              <span className="hidden sm:inline">Report Issue</span>
              <span className="sm:hidden">Report</span>
            </button>
          </div>
        </div>
      </header>

      <main>
        {/* Hero Section */}
        <section id="overview" className="bg-white border-b border-slate-200">
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
            <div className="grid gap-10 lg:grid-cols-12 lg:items-stretch">
              <div className="flex flex-col justify-center lg:col-span-6">
                <p className="text-sm font-medium text-blue-700">
                  Municipal Public Works &amp; Resident Portal
                </p>
                <h1
                  className="mt-3 font-display font-bold tracking-tight text-slate-900 text-balance"
                  style={{ fontSize: 'clamp(2.25rem, 4vw, 3.35rem)', lineHeight: 1.1 }}
                >
                  Report local infrastructure issues and track every repair to resolution.
                </h1>
                <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600">
                  CivicTrack connects neighborhood residents directly with municipal maintenance crews. Submit geolocated photographs, receive verified status updates, and respond to staff clarifications in one unified record.
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-3 sm:gap-4">
                  <Link
                    to={user ? getDashboardPathForRole(user.role) : '/register'}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-blue-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>{user ? 'Open My Workspace' : 'Submit an Issue'}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <Link
                    to="/login"
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>Sign In to Portal</span>
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="h-full overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                  <ImageWithFallback
                    src="/src/assets/images/hero_civic_street_1796896533732.jpg"
                    alt="Clean modern municipal boulevard with paved roadway, streetlights, and pedestrian walkways"
                    className="h-72 w-full object-cover sm:h-80 lg:h-full"
                  />
                </div>
              </div>
            </div>

            {/* 4-column Service Strip directly below Hero */}
            <div className="mt-12 grid grid-cols-2 gap-4 border-t border-slate-200 pt-8 sm:grid-cols-4">
              <div>
                <p className="font-display text-2xl font-bold text-slate-900 tabular-nums">6</p>
                <p className="mt-1 text-xs font-medium text-slate-600">Municipal Issue Categories</p>
              </div>
              <div>
                <p className="font-display text-2xl font-bold text-slate-900 tabular-nums">24 hr</p>
                <p className="mt-1 text-xs font-medium text-slate-600">Urgent Triage Target</p>
              </div>
              <div>
                <p className="font-display text-2xl font-bold text-slate-900 tabular-nums">100%</p>
                <p className="mt-1 text-xs font-medium text-slate-600">Audited Action Timeline</p>
              </div>
              <div>
                <p className="font-display text-2xl font-bold text-slate-900 tabular-nums">Direct</p>
                <p className="mt-1 text-xs font-medium text-slate-600">Staff &amp; Resident Messaging</p>
              </div>
            </div>
          </div>
        </section>

        {/* Workflow Section */}
        <section id="workflow" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              End-to-end accountability from report submission to field sign-off
            </h2>
            <p className="mt-3 text-base text-slate-600">
              Every submission receives a permanent tracking reference number, SLA due date, and transparent activity history.
            </p>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-lg border border-slate-200 bg-white p-6">
              <h3 className="font-display text-base font-semibold text-slate-900">
                01. Report &amp; Photograph
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                Residents select a category, enter street location details, and attach inspection photos in under two minutes.
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-6">
              <h3 className="font-display text-base font-semibold text-slate-900">
                02. Triage &amp; Assignment
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                Public works coordinators review incoming queues, assign field owners, and set urgency priorities.
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-6">
              <h3 className="font-display text-base font-semibold text-slate-900">
                03. Two-Way Clarification
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                Staff can request exact meter markings or access details directly inside the ticket thread with instant alerts.
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-6">
              <h3 className="font-display text-base font-semibold text-slate-900">
                04. Verified Resolution
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                Completed repairs record resolution timestamps, field notes, and a permanent audit trail for administrators.
              </p>
            </div>
          </div>
        </section>

        {/* Field Operations Showcase */}
        <section className="border-y border-slate-200 bg-white">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">
                  Recent Municipal Operations
                </h2>
                <p className="mt-2 text-sm text-slate-600">
                  Documented public works dispatches tracked through CivicTrack.
                </p>
              </div>
              <Link
                to="/track"
                className="text-sm font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap"
              >
                Open full issue tracker →
              </Link>
            </div>

            <div className="mt-8 grid gap-8 md:grid-cols-2">
              <article className="overflow-hidden rounded-lg border border-slate-200 bg-white">
                <ImageWithFallback
                  src="/src/assets/images/issue_road_repair_1796896533311.jpg"
                  alt="Municipal public works crew inspecting asphalt repair zone at Main St and 4th Ave"
                  className="aspect-[4/3] w-full object-cover"
                />
                <div className="p-6">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono font-medium text-slate-700">CT-2026-0001</span>
                    <span aria-hidden="true">·</span>
                    <span>Road &amp; Pavement Damage</span>
                    <span aria-hidden="true">·</span>
                    <span>Main St &amp; 4th Ave</span>
                  </div>
                  <h3 className="mt-2 font-display text-lg font-semibold text-slate-900">
                    Westbound asphalt safety patching and lane inspection
                  </h3>
                  <p className="mt-2 text-sm text-slate-600">
                    Dispatched within 24 hours of resident photo submission; temporary cones placed ahead of permanent hot-mix infill.
                  </p>
                </div>
              </article>

              <article className="overflow-hidden rounded-lg border border-slate-200 bg-white">
                <ImageWithFallback
                  src="/src/assets/images/issue_streetlight_park_1796896532925.jpg"
                  alt="Illuminated neighborhood pedestrian trail after municipal LED streetlight repair"
                  className="aspect-[4/3] w-full object-cover"
                />
                <div className="p-6">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono font-medium text-slate-700">CT-2026-0002</span>
                    <span aria-hidden="true">·</span>
                    <span>Streetlights &amp; Signals</span>
                    <span aria-hidden="true">·</span>
                    <span>Cedar Creek Trail</span>
                  </div>
                  <h3 className="mt-2 font-display text-lg font-semibold text-slate-900">
                    Trail lighting restoration along Cedar Creek North Entrance
                  </h3>
                  <p className="mt-2 text-sm text-slate-600">
                    Electrical crew replaced failed photocell relay and dual LED drivers on poles #14 and #15, restoring evening visibility.
                  </p>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* Quick Reference Tracker */}
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="rounded-lg border border-slate-200 bg-white p-6 sm:p-8">
            <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
              <div className="lg:col-span-5">
                <h2 className="font-display text-xl font-bold text-slate-900">
                  Check an existing report status
                </h2>
                <p className="mt-2 text-sm text-slate-600">
                  Enter any CivicTrack reference number to inspect live municipal progress and activity updates.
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
                    className="min-h-[44px] flex-1 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm font-mono text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                  />
                  <button
                    type="submit"
                    disabled={trackLoading}
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
                  >
                    <Search className="h-4 w-4" aria-hidden="true" />
                    <span>{trackLoading ? 'Looking up...' : 'Track'}</span>
                  </button>
                </form>
                {trackError && (
                  <p role="alert" className="mt-3 text-sm text-red-700">
                    {trackError}
                  </p>
                )}
              </div>

              <div className="lg:col-span-7">
                {trackResult ? (
                  <div className="rounded-md border border-slate-200 bg-slate-50 p-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono text-sm font-semibold text-slate-900">
                          {trackResult.referenceNumber}
                        </span>
                        <span className="text-slate-300" aria-hidden="true">·</span>
                        <span className="text-xs text-slate-600">{trackResult.categoryName}</span>
                      </div>
                      <StatusBadge status={trackResult.status} />
                    </div>
                    <h3 className="mt-2 font-display text-base font-semibold text-slate-900">
                      {trackResult.title}
                    </h3>
                    <p className="mt-1 text-xs text-slate-600">
                      Location: {trackResult.location} · Submitted {formatDate(trackResult.createdAt)}
                      {trackResult.assignedStaffName ? ` · Assigned to ${trackResult.assignedStaffName}` : ''}
                    </p>
                    {trackResult.history.length > 0 && (
                      <div className="mt-4 border-t border-slate-200 pt-3 space-y-2">
                        {trackResult.history.slice(0, 3).map((item) => (
                          <div key={item.id} className="flex items-start gap-2 text-xs text-slate-600">
                            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-700" aria-hidden="true" />
                            <span>
                              <strong className="font-medium text-slate-800">{item.description}</strong>{' '}
                              <span className="text-slate-500">({formatDate(item.createdAt)})</span>
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="rounded-md border border-dashed border-slate-300 bg-slate-50/70 p-6 text-sm text-slate-600">
                    Try looking up <span className="font-mono font-medium text-slate-900">CT-2026-0001</span> or{' '}
                    <span className="font-mono font-medium text-slate-900">CT-2026-0002</span> to preview live municipal tracking details from the database.
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-8 text-xs text-slate-500 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <span className="font-display font-semibold text-slate-800">CivicTrack</span>
            <span aria-hidden="true">·</span>
            <span>Community Issue Reporting &amp; Resolution Platform</span>
          </div>
          <div className="flex items-center gap-6">
            <Link to="/track" className="hover:text-slate-900">Track Issue</Link>
            <Link to="/login" className="hover:text-slate-900">Sign In</Link>
            <Link to="/register" className="hover:text-slate-900">Resident Registration</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
