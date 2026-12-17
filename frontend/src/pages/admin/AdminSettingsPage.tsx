import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Building2,
  Clock3,
  Camera,
  Globe2,
  Save,
  Settings2,
  Sparkles,
} from 'lucide-react';
import { motion } from 'motion/react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { ErrorBanner, TableSkeleton } from '../../components/FeedbackStates';
import { adminService } from '../../services/civicService';
import { extractApiError } from '../../services/api';
import { formatDateTime } from '../../utils/format';

export function AdminSettingsPage() {
  const [municipalityName, setMunicipalityName] = useState('');
  const [defaultSlaDays, setDefaultSlaDays] = useState(7);
  const [highSlaDays, setHighSlaDays] = useState(3);
  const [urgentSlaDays, setUrgentSlaDays] = useState(1);
  const [maxImagesPerReport, setMaxImagesPerReport] = useState(4);
  const [allowPublicTracking, setAllowPublicTracking] = useState(true);
  const [updatedAt, setUpdatedAt] = useState('');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const s = await adminService.getSettings();
      setMunicipalityName(s.municipalityName);
      setDefaultSlaDays(s.defaultSlaDays);
      setHighSlaDays(s.highSlaDays);
      setUrgentSlaDays(s.urgentSlaDays);
      setMaxImagesPerReport(s.maxImagesPerReport);
      setAllowPublicTracking(s.allowPublicTracking);
      setUpdatedAt(s.updatedAt);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load application settings.').message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSavedMsg(null);
    try {
      const updated = await adminService.updateSettings({
        municipalityName: municipalityName.trim(),
        defaultSlaDays,
        highSlaDays,
        urgentSlaDays,
        maxImagesPerReport,
        allowPublicTracking,
      });
      setUpdatedAt(updated.updatedAt);
      setSavedMsg('Operational settings saved.');
    } catch (err) {
      setError(extractApiError(err, 'Failed to save settings.').message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout title="Application Settings" breadcrumb="Admin Console / Operational Settings">
      <div className="mx-auto max-w-2xl space-y-5">
        {error && <ErrorBanner message={error} onRetry={() => void load()} />}
        {savedMsg && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-xl border border-accent-200/80 bg-accent-50 px-4 py-3 text-sm text-accent-800 animate-fade-up"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 text-accent-600" aria-hidden="true" />
            <span className="font-medium">{savedMsg}</span>
          </div>
        )}

        {loading ? (
          <TableSkeleton rows={4} />
        ) : (
          <motion.form
            onSubmit={handleSave}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="relative overflow-hidden rounded-3xl border border-border bg-surface shadow-card"
          >
            {/* Colored header */}
            <div className="relative overflow-hidden border-b border-border p-5 sm:p-6">
              <div aria-hidden="true" className="absolute inset-0 bg-mesh-royal" />
              <div aria-hidden="true" className="absolute inset-0 bg-grid opacity-30" />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-14 -top-14 h-48 w-48 rounded-full bg-indigo-400/40 blur-3xl animate-drift-blob"
              />

              <div className="relative flex items-start gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-royal text-white shadow-glow">
                  <Settings2 className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/80 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-indigo-700 backdrop-blur">
                    <Sparkles className="h-3 w-3" aria-hidden="true" />
                    Operational configuration
                  </span>
                  <h2 className="mt-2 font-display text-xl font-bold tracking-tight text-ink-900">
                    Municipal SLA &amp; Portal Configuration
                  </h2>
                  <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-ink-500">
                    <Clock3 className="h-3 w-3" aria-hidden="true" />
                    Last updated {formatDateTime(updatedAt)}
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-5 p-5 sm:p-6">
              <div>
                <label htmlFor="set-muni" className="block text-sm font-semibold text-ink-700">
                  Municipality / Organization Name
                </label>
                <div className="relative">
                  <Building2
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400"
                    aria-hidden="true"
                  />
                  <input
                    id="set-muni"
                    type="text"
                    required
                    value={municipalityName}
                    onChange={(e) => setMunicipalityName(e.target.value)}
                    className="input mt-1.5 pl-9"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="rounded-2xl border border-border bg-gradient-to-b from-ink-50/60 to-surface p-3.5">
                  <label
                    htmlFor="set-def-sla"
                    className="block text-xs font-semibold uppercase tracking-wider text-ink-500"
                  >
                    Medium SLA (days)
                  </label>
                  <input
                    id="set-def-sla"
                    type="number"
                    min={1}
                    max={60}
                    value={defaultSlaDays}
                    onChange={(e) => setDefaultSlaDays(Number(e.target.value))}
                    className="input mt-1.5 text-lg font-semibold tabular-nums"
                  />
                </div>
                <div className="rounded-2xl border border-warn-200/80 bg-warn-50/60 p-3.5">
                  <label
                    htmlFor="set-high-sla"
                    className="block text-xs font-semibold uppercase tracking-wider text-warn-700"
                  >
                    High SLA (days)
                  </label>
                  <input
                    id="set-high-sla"
                    type="number"
                    min={1}
                    max={30}
                    value={highSlaDays}
                    onChange={(e) => setHighSlaDays(Number(e.target.value))}
                    className="input mt-1.5 text-lg font-semibold tabular-nums"
                  />
                </div>
                <div className="rounded-2xl border border-danger-200/80 bg-danger-50/60 p-3.5">
                  <label
                    htmlFor="set-urg-sla"
                    className="block text-xs font-semibold uppercase tracking-wider text-danger-700"
                  >
                    Urgent SLA (days)
                  </label>
                  <input
                    id="set-urg-sla"
                    type="number"
                    min={1}
                    max={14}
                    value={urgentSlaDays}
                    onChange={(e) => setUrgentSlaDays(Number(e.target.value))}
                    className="input mt-1.5 text-lg font-semibold tabular-nums"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-border bg-gradient-to-b from-ink-50/60 to-surface p-3.5">
                  <label
                    htmlFor="set-max-img"
                    className="block text-xs font-semibold uppercase tracking-wider text-ink-500"
                  >
                    Max photos per report
                  </label>
                  <div className="relative">
                    <Camera
                      className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400"
                      aria-hidden="true"
                    />
                    <input
                      id="set-max-img"
                      type="number"
                      min={1}
                      max={8}
                      value={maxImagesPerReport}
                      onChange={(e) => setMaxImagesPerReport(Number(e.target.value))}
                      className="input mt-1.5 pl-9 text-lg font-semibold tabular-nums"
                    />
                  </div>
                </div>

                <label
                  htmlFor="set-public-tracking"
                  className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-border bg-gradient-to-b from-ink-50/60 to-surface p-3.5 transition-colors hover:border-brand-200"
                >
                  <span className="flex items-start gap-2.5">
                    <Globe2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" />
                    <span>
                      <span className="block text-sm font-semibold text-ink-800">
                        Allow public reference tracking
                      </span>
                      <span className="mt-0.5 block text-xs text-ink-500">
                        Citizens can look up reports by reference number without signing in.
                      </span>
                    </span>
                  </span>
                  <span className="relative inline-flex shrink-0">
                    <input
                      id="set-public-tracking"
                      type="checkbox"
                      checked={allowPublicTracking}
                      onChange={(e) => setAllowPublicTracking(e.target.checked)}
                      className="peer sr-only"
                    />
                    <span className="block h-6 w-11 rounded-full bg-ink-200 transition-colors peer-checked:bg-gradient-royal peer-focus-visible:ring-4 peer-focus-visible:ring-brand-200" />
                    <span className="pointer-events-none absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow-soft transition-transform peer-checked:translate-x-5" />
                  </span>
                </label>
              </div>

              <div className="flex justify-end border-t border-border pt-5">
                <button
                  type="submit"
                  disabled={saving}
                  className="btn btn-primary min-h-[48px] w-full px-5 py-2 text-sm sm:w-auto"
                >
                  <Save className="h-4 w-4" aria-hidden="true" />
                  {saving ? 'Saving...' : 'Save Settings'}
                </button>
              </div>
            </div>
          </motion.form>
        )}
      </div>
    </DashboardLayout>
  );
}