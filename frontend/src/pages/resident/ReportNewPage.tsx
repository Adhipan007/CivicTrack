import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ImagePlus,
  Trash2,
  MapPin,
  Tag,
  FileText,
  Camera,
  Sparkles,
  AlertCircle,
  CheckCircle2,
  Compass,
} from 'lucide-react';
import { motion } from 'motion/react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { ErrorBanner } from '../../components/FeedbackStates';
import { CategoryDTO } from '../../shared/civicDomain';
import { categoryService, reportService } from '../../services/civicService';
import { extractApiError } from '../../services/api';

export function ReportNewPage() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState<CategoryDTO[]>([]);
  const [catLoading, setCatLoading] = useState(true);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [location, setLocation] = useState('');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    let active = true;
    categoryService
      .list(true)
      .then((list) => {
        if (!active) return;
        setCategories(list);
        if (list.length > 0) setCategoryId(list[0].id);
      })
      .catch((err) => {
        if (active) setError(extractApiError(err, 'Failed to load issue categories.').message);
      })
      .finally(() => {
        if (active) setCatLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const urls = files.map((file) => URL.createObjectURL(file));
    setPreviews(urls);
    return () => {
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [files]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files ?? []);
    if (selected.length === 0) return;
    const combined = [...files, ...selected].slice(0, 4);
    setFiles(combined);
    e.target.value = '';
  };

  const removeFile = (idx: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const localErrors: Record<string, string> = {};
    if (title.trim().length < 5) localErrors.title = 'Title must be at least 5 characters.';
    if (description.trim().length < 15) {
      localErrors.description = 'Description must be at least 15 characters.';
    }
    if (!categoryId) localErrors.categoryId = 'Please choose an issue category.';
    if (location.trim().length < 4) localErrors.location = 'Please provide a clear street location.';

    if (Object.keys(localErrors).length > 0) {
      setFieldErrors(localErrors);
      setError('Please complete all required issue details.');
      return;
    }

    setSubmitting(true);
    setError(null);
    setFieldErrors({});

    try {
      const formData = new FormData();
      formData.append('title', title.trim());
      formData.append('description', description.trim());
      formData.append('categoryId', categoryId);
      formData.append('location', location.trim());
      if (latitude.trim()) formData.append('latitude', latitude.trim());
      if (longitude.trim()) formData.append('longitude', longitude.trim());
      for (const f of files) {
        formData.append('images', f);
      }

      const created = await reportService.create(formData);
      navigate(`/reports/${created.id}`, {
        replace: true,
        state: { justCreatedRef: created.referenceNumber },
      });
    } catch (err) {
      const parsed = extractApiError(err, 'Failed to submit report.');
      setError(parsed.message);
      setFieldErrors(parsed.fieldErrors);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout
      title="Report New Issue"
      breadcrumb="Resident Portal / Submit Issue"
    >
      <div className="mx-auto max-w-3xl space-y-5">
        {/* ── Colorful header hero ──────────────────────── */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="relative overflow-hidden rounded-3xl border border-border p-5 sm:p-6"
        >
          <div aria-hidden="true" className="absolute inset-0 bg-mesh-warm" />
          <div aria-hidden="true" className="absolute inset-0 bg-grid opacity-30" />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-14 -top-14 h-48 w-48 rounded-full bg-warn-400/40 blur-3xl animate-drift-blob"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-16 -left-10 h-48 w-48 rounded-full bg-brand-400/40 blur-3xl animate-drift-blob"
            style={{ animationDelay: '3.5s' }}
          />

          <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/80 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-warn-700 backdrop-blur">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                New report
              </span>
              <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-ink-900 text-balance">
                Describe the issue clearly so crews can act fast
              </h2>
              <p className="mt-1.5 max-w-lg text-sm text-ink-600 text-pretty">
                Accurate location, category, and photos cut resolution time. Optional GPS
                coordinates help crews find the exact spot.
              </p>
            </div>

            {/* 3D floating badge */}
            <div className="perspective-1200 shrink-0">
              <div className="card-3d relative flex items-center gap-3 rounded-2xl border border-white/70 bg-white/85 px-4 py-3 shadow-lift backdrop-blur">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-sunset text-white shadow-glow">
                  <Camera className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">
                    Photos
                  </p>
                  <p className="font-display text-lg font-bold leading-none text-ink-900 tabular-nums">
                    {files.length} / 4
                  </p>
                </div>
              </div>
            </div>
          </div>
        </motion.section>

        {/* ── Error banner ──────────────────────────────── */}
        {error && (
          <div>
            <ErrorBanner message={error} />
          </div>
        )}

        {/* ── Form card ─────────────────────────────────── */}
        <motion.form
          onSubmit={handleSubmit}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          className="space-y-6 rounded-3xl border border-border bg-surface p-5 shadow-card sm:p-8"
        >
          {/* Section: Basics */}
          <section className="space-y-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                <FileText className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <h3 className="font-display text-base font-semibold tracking-tight text-ink-900">
                  Issue details
                </h3>
                <p className="text-xs text-ink-500">
                  A clear title helps staff triage quickly.
                </p>
              </div>
            </div>

            <div>
              <label htmlFor="issue-title" className="block text-sm font-medium text-ink-700">
                Issue title
              </label>
              <input
                id="issue-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Broken streetlight at Oak Ave & 7th St"
                className="input mt-1.5"
              />
              {fieldErrors.title && (
                <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-danger-700">
                  <AlertCircle className="h-3 w-3 shrink-0" aria-hidden="true" />
                  {fieldErrors.title}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="issue-description" className="block text-sm font-medium text-ink-700">
                Detailed description
              </label>
              <textarea
                id="issue-description"
                rows={4}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the problem, safety impact, and any helpful landmarks..."
                className="input mt-1.5 resize-y leading-relaxed"
              />
              {fieldErrors.description && (
                <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-danger-700">
                  <AlertCircle className="h-3 w-3 shrink-0" aria-hidden="true" />
                  {fieldErrors.description}
                </p>
              )}
            </div>
          </section>

          {/* Divider */}
          <div className="divider" />

          {/* Section: Category + location */}
          <section className="space-y-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent-50 text-accent-600">
                <Tag className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <h3 className="font-display text-base font-semibold tracking-tight text-ink-900">
                  Category &amp; location
                </h3>
                <p className="text-xs text-ink-500">
                  Choose the closest category and provide a clear street address.
                </p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="issue-category" className="block text-sm font-medium text-ink-700">
                  Category
                </label>
                <div className="relative">
                  <Tag
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400"
                    aria-hidden="true"
                  />
                  <select
                    id="issue-category"
                    value={categoryId}
                    disabled={catLoading}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="input mt-1.5 appearance-none pl-9 pr-8"
                  >
                    {categories.length === 0 ? (
                      <option value="">Loading categories...</option>
                    ) : (
                      categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))
                    )}
                  </select>
                </div>
                {fieldErrors.categoryId && (
                  <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-danger-700">
                    <AlertCircle className="h-3 w-3 shrink-0" aria-hidden="true" />
                    {fieldErrors.categoryId}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="issue-location" className="block text-sm font-medium text-ink-700">
                  Street address or landmark
                </label>
                <div className="relative">
                  <MapPin
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400"
                    aria-hidden="true"
                  />
                  <input
                    id="issue-location"
                    type="text"
                    required
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g. 420 Oak Avenue, North Corner"
                    className="input mt-1.5 pl-9"
                  />
                </div>
                {fieldErrors.location && (
                  <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-danger-700">
                    <AlertCircle className="h-3 w-3 shrink-0" aria-hidden="true" />
                    {fieldErrors.location}
                  </p>
                )}
              </div>
            </div>
          </section>

          {/* Divider */}
          <div className="divider" />

          {/* Section: Coordinates */}
          <section className="space-y-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-ink-100 text-ink-600">
                <Compass className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <h3 className="font-display text-base font-semibold tracking-tight text-ink-900">
                  GPS coordinates{' '}
                  <span className="font-normal text-ink-400">(optional)</span>
                </h3>
                <p className="text-xs text-ink-500">
                  Exact latitude and longitude speed up crew routing.
                </p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="issue-lat" className="block text-sm font-medium text-ink-700">
                  Latitude
                </label>
                <input
                  id="issue-lat"
                  type="number"
                  step="any"
                  value={latitude}
                  onChange={(e) => setLatitude(e.target.value)}
                  placeholder="45.5231"
                  className="input mt-1.5 font-mono"
                />
              </div>
              <div>
                <label htmlFor="issue-lng" className="block text-sm font-medium text-ink-700">
                  Longitude
                </label>
                <input
                  id="issue-lng"
                  type="number"
                  step="any"
                  value={longitude}
                  onChange={(e) => setLongitude(e.target.value)}
                  placeholder="-122.6765"
                  className="input mt-1.5 font-mono"
                />
              </div>
            </div>
          </section>

          {/* Divider */}
          <div className="divider" />

          {/* Section: Photos */}
          <section className="space-y-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-warn-50 text-warn-600">
                <Camera className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <h3 className="font-display text-base font-semibold tracking-tight text-ink-900">
                  Photographs{' '}
                  <span className="font-normal text-ink-400">(optional)</span>
                </h3>
                <p className="text-xs text-ink-500">
                  Up to 4 JPG / PNG / WEBP files, 5 MB each.
                </p>
              </div>
            </div>

            {/* Drop zone / attach button */}
            <label
              htmlFor="issue-photos"
              className="group relative flex cursor-pointer flex-col items-center justify-center gap-2 overflow-hidden rounded-2xl border-2 border-dashed border-border bg-gradient-to-b from-ink-50/60 to-surface px-5 py-7 text-center transition-all duration-300 hover:border-brand-300 hover:bg-brand-50/40"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-mesh-cool opacity-0 transition-opacity duration-300 group-hover:opacity-60"
              />
              <span className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-brand-emerald text-white shadow-glow transition-transform duration-300 group-hover:scale-110">
                <ImagePlus className="h-6 w-6" aria-hidden="true" />
              </span>
              <span className="relative text-sm font-semibold text-ink-800">
                Click to attach photos
              </span>
              <span className="relative text-xs text-ink-500">
                {files.length} / 4 selected
              </span>
              <input
                id="issue-photos"
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileSelect}
                className="sr-only"
              />
            </label>

            {previews.length > 0 && (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {previews.map((url, idx) => (
                  <motion.div
                    key={url}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.3 }}
                    className="group relative overflow-hidden rounded-xl border border-border bg-ink-100 shadow-soft"
                  >
                    <img
                      src={url}
                      alt={`Selected attachment ${idx + 1}`}
                      className="h-24 w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    {/* Gradient overlay */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink-950/40 via-transparent to-transparent opacity-0 transition-opacity group-hover:opacity-100"
                    />
                    <button
                      type="button"
                      onClick={() => removeFile(idx)}
                      aria-label={`Remove attachment ${idx + 1}`}
                      className="absolute right-1.5 top-1.5 flex h-8 w-8 items-center justify-center rounded-lg bg-ink-950/75 text-white backdrop-blur-sm transition-all hover:scale-110 hover:bg-danger-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                    <span className="absolute bottom-1.5 left-1.5 rounded-md bg-ink-950/70 px-1.5 py-0.5 text-[10px] font-semibold text-white backdrop-blur-sm">
                      #{idx + 1}
                    </span>
                  </motion.div>
                ))}
              </div>
            )}

            {files.length === 4 && (
              <p className="inline-flex items-center gap-1.5 rounded-full bg-accent-50 px-2.5 py-1 text-xs font-semibold text-accent-700">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                Maximum of 4 photos attached
              </p>
            )}
          </section>

          {/* ── Actions ───────────────────────────────────── */}
          <div className="flex flex-col-reverse gap-3 border-t border-border pt-6 sm:flex-row sm:items-center sm:justify-end">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="btn btn-outline min-h-[44px] px-4 py-2 text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || catLoading}
              className="btn btn-primary min-h-[48px] px-5 py-2 text-sm"
            >
              {submitting ? (
                <>
                  <span
                    aria-hidden="true"
                    className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
                  />
                  Submitting Report...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  Submit Issue Report
                </>
              )}
            </button>
          </div>
        </motion.form>
      </div>
    </DashboardLayout>
  );
}