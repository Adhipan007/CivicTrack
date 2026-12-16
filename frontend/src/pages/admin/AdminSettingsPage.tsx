import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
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
            className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
            <span>{savedMsg}</span>
          </div>
        )}

        {loading ? (
          <TableSkeleton rows={4} />
        ) : (
          <form onSubmit={handleSave} className="rounded-lg border border-slate-200 bg-white p-6 space-y-5">
            <div className="border-b border-slate-200 pb-4">
              <h2 className="font-display text-base font-semibold text-slate-900">
                Municipal SLA &amp; Portal Configuration
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Last updated {formatDateTime(updatedAt)}
              </p>
            </div>

            <div>
              <label htmlFor="set-muni" className="block text-sm font-medium text-slate-700">
                Municipality / Organization Name
              </label>
              <input
                id="set-muni"
                type="text"
                required
                value={municipalityName}
                onChange={(e) => setMunicipalityName(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-md border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label htmlFor="set-def-sla" className="block text-xs font-medium text-slate-700">
                  Medium SLA (days)
                </label>
                <input
                  id="set-def-sla"
                  type="number"
                  min={1}
                  max={60}
                  value={defaultSlaDays}
                  onChange={(e) => setDefaultSlaDays(Number(e.target.value))}
                  className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="set-high-sla" className="block text-xs font-medium text-slate-700">
                  High SLA (days)
                </label>
                <input
                  id="set-high-sla"
                  type="number"
                  min={1}
                  max={30}
                  value={highSlaDays}
                  onChange={(e) => setHighSlaDays(Number(e.target.value))}
                  className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="set-urg-sla" className="block text-xs font-medium text-slate-700">
                  Urgent SLA (days)
                </label>
                <input
                  id="set-urg-sla"
                  type="number"
                  min={1}
                  max={14}
                  value={urgentSlaDays}
                  onChange={(e) => setUrgentSlaDays(Number(e.target.value))}
                  className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm tabular-nums"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 items-center">
              <div>
                <label htmlFor="set-max-img" className="block text-xs font-medium text-slate-700">
                  Max photos per report
                </label>
                <input
                  id="set-max-img"
                  type="number"
                  min={1}
                  max={8}
                  value={maxImagesPerReport}
                  onChange={(e) => setMaxImagesPerReport(Number(e.target.value))}
                  className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm tabular-nums"
                />
              </div>

              <label className="mt-2 sm:mt-4 inline-flex min-h-[44px] items-center gap-2.5 text-sm font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={allowPublicTracking}
                  onChange={(e) => setAllowPublicTracking(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-blue-700"
                />
                <span>Allow public reference tracking</span>
              </label>
            </div>

            <div className="flex justify-end border-t border-slate-200 pt-4">
              <button
                type="submit"
                disabled={saving}
                className="min-h-[44px] w-full sm:w-auto rounded-md bg-blue-700 px-5 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Save Settings'}
              </button>
            </div>
          </form>
        )}
      </div>
    </DashboardLayout>
  );
}
