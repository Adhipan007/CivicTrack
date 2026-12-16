import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ImagePlus, Trash2 } from 'lucide-react';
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
      <div className="mx-auto max-w-3xl">
        {error && (
          <div className="mb-5">
            <ErrorBanner message={error} />
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="rounded-lg border border-slate-200 bg-white p-6 sm:p-8 space-y-6"
        >
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Issue Details
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Provide accurate location and condition details so public works crews can dispatch quickly.
            </p>
          </div>

          <div>
            <label htmlFor="issue-title" className="block text-sm font-medium text-slate-700">
              Issue title
            </label>
            <input
              id="issue-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Broken streetlight at Oak Ave & 7th St"
              className="mt-1.5 min-h-[44px] w-full rounded-md border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
            {fieldErrors.title && <p className="mt-1 text-xs text-red-600">{fieldErrors.title}</p>}
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="issue-category" className="block text-sm font-medium text-slate-700">
                Category
              </label>
              <select
                id="issue-category"
                value={categoryId}
                disabled={catLoading}
                onChange={(e) => setCategoryId(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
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
              {fieldErrors.categoryId && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.categoryId}</p>
              )}
            </div>

            <div>
              <label htmlFor="issue-location" className="block text-sm font-medium text-slate-700">
                Street address or landmark
              </label>
              <input
                id="issue-location"
                type="text"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. 420 Oak Avenue, North Corner"
                className="mt-1.5 min-h-[44px] w-full rounded-md border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
              {fieldErrors.location && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.location}</p>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="issue-description" className="block text-sm font-medium text-slate-700">
              Detailed description
            </label>
            <textarea
              id="issue-description"
              rows={4}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the problem, safety impact, and any helpful landmarks..."
              className="mt-1.5 w-full rounded-md border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
            {fieldErrors.description && (
              <p className="mt-1 text-xs text-red-600">{fieldErrors.description}</p>
            )}
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="issue-lat" className="block text-sm font-medium text-slate-700">
                Latitude <span className="font-normal text-slate-400">(optional)</span>
              </label>
              <input
                id="issue-lat"
                type="number"
                step="any"
                value={latitude}
                onChange={(e) => setLatitude(e.target.value)}
                placeholder="45.5231"
                className="mt-1.5 min-h-[44px] w-full rounded-md border border-slate-300 px-3.5 py-2 text-sm font-mono text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            </div>
            <div>
              <label htmlFor="issue-lng" className="block text-sm font-medium text-slate-700">
                Longitude <span className="font-normal text-slate-400">(optional)</span>
              </label>
              <input
                id="issue-lng"
                type="number"
                step="any"
                value={longitude}
                onChange={(e) => setLongitude(e.target.value)}
                placeholder="-122.6765"
                className="mt-1.5 min-h-[44px] w-full rounded-md border border-slate-300 px-3.5 py-2 text-sm font-mono text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            </div>
          </div>

          <div>
            <label htmlFor="issue-photos" className="block text-sm font-medium text-slate-700">
              Photographs <span className="font-normal text-slate-400">(optional, up to 4 JPG/PNG/WEBP, 5MB each)</span>
            </label>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <label
                htmlFor="issue-photos"
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-md border border-slate-300 bg-slate-50 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 transition-colors"
              >
                <ImagePlus className="h-4 w-4" aria-hidden="true" />
                <span>Attach Photos</span>
                <input
                  id="issue-photos"
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileSelect}
                  className="sr-only"
                />
              </label>
              <span className="text-xs text-slate-500 tabular-nums">
                {files.length} / 4 selected
              </span>
            </div>

            {previews.length > 0 && (
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {previews.map((url, idx) => (
                  <div key={url} className="relative overflow-hidden rounded-md border border-slate-200 bg-slate-100">
                    <img
                      src={url}
                      alt={`Selected attachment ${idx + 1}`}
                      className="h-24 w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => removeFile(idx)}
                      aria-label={`Remove attachment ${idx + 1}`}
                      className="absolute right-1.5 top-1.5 flex h-8 w-8 items-center justify-center rounded bg-slate-900/75 text-white hover:bg-slate-900"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:items-center sm:justify-end">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="min-h-[44px] rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || catLoading}
              className="min-h-[44px] rounded-md bg-blue-700 px-5 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60"
            >
              {submitting ? 'Submitting Report...' : 'Submit Issue Report'}
            </button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
}
