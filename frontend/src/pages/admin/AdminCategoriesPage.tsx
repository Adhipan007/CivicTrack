import React, { useCallback, useEffect, useState } from 'react';
import {
  Plus,
  Trash2,
  Pencil,
  Power,
  Tag,
  Sparkles,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { motion } from 'motion/react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { ConfirmModal } from '../../components/ConfirmModal';
import { EmptyState, ErrorBanner, TableSkeleton } from '../../components/FeedbackStates';
import { CategoryDTO } from '../../shared/civicDomain';
import { categoryService } from '../../services/civicService';
import { extractApiError } from '../../services/api';
import { formatDate } from '../../utils/format';

export function AdminCategoriesPage() {
  const [categories, setCategories] = useState<CategoryDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);

  const [editingCat, setEditingCat] = useState<CategoryDTO | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CategoryDTO | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await categoryService.list();
      setCategories(list);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load categories.').message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    setError(null);
    try {
      if (editingCat) {
        await categoryService.update(editingCat.id, {
          name: name.trim(),
          description: description.trim(),
          active: editingCat.active,
        });
        setEditingCat(null);
      } else {
        await categoryService.create({
          name: name.trim(),
          description: description.trim(),
          active: true,
        });
      }
      setName('');
      setDescription('');
      await load();
    } catch (err) {
      setError(extractApiError(err, 'Failed to save category.').message);
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (cat: CategoryDTO) => {
    setError(null);
    try {
      await categoryService.update(cat.id, {
        name: cat.name,
        description: cat.description,
        active: !cat.active,
      });
      await load();
    } catch (err) {
      setError(extractApiError(err, 'Failed to update category status.').message);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await categoryService.remove(deleteTarget.id);
      setDeleteTarget(null);
      await load();
    } catch (err) {
      setError(extractApiError(err, 'Cannot delete category.').message);
      setDeleteTarget(null);
    }
  };

  return (
    <DashboardLayout title="Category Management" breadcrumb="Admin Console / Issue Categories">
      {error && <ErrorBanner message={error} onRetry={() => void load()} />}

      {/* ── Form hero ─────────────────────────────────── */}
      <motion.form
        onSubmit={handleSave}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="relative overflow-hidden rounded-2xl border border-border p-5 shadow-soft sm:p-6 space-y-4"
      >
        <div aria-hidden="true" className="absolute inset-0 bg-mesh-royal" />
        <div aria-hidden="true" className="absolute inset-0 bg-grid opacity-30" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-14 -top-14 h-48 w-48 rounded-full bg-indigo-400/40 blur-3xl animate-drift-blob"
        />

        <div className="relative flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-royal text-white shadow-glow">
            {editingCat ? (
              <Pencil className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Plus className="h-4 w-4" aria-hidden="true" />
            )}
          </span>
          <h2 className="font-display text-base font-semibold tracking-tight text-ink-900">
            {editingCat ? `Edit Category: ${editingCat.name}` : 'Add Issue Category'}
          </h2>
        </div>

        <div className="relative grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="cat-name" className="block text-xs font-semibold text-ink-700">
              Category name
            </label>
            <div className="relative">
              <Tag
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400"
                aria-hidden="true"
              />
              <input
                id="cat-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Sidewalk Accessibility"
                className="input mt-1.5 pl-9"
              />
            </div>
          </div>
          <div>
            <label htmlFor="cat-desc" className="block text-xs font-semibold text-ink-700">
              Description
            </label>
            <input
              id="cat-desc"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short guidance shown to residents"
              className="input mt-1.5"
            />
          </div>
        </div>

        <div className="relative flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          {editingCat && (
            <button
              type="button"
              onClick={() => {
                setEditingCat(null);
                setName('');
                setDescription('');
              }}
              className="btn btn-outline min-h-[44px] px-4 py-2 text-xs"
            >
              Cancel Edit
            </button>
          )}
          <button
            type="submit"
            disabled={saving}
            className="btn btn-primary min-h-[44px] px-4 py-2 text-xs"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{saving ? 'Saving...' : editingCat ? 'Update Category' : 'Add Category'}</span>
          </button>
        </div>
      </motion.form>

      {loading ? (
        <TableSkeleton rows={5} />
      ) : categories.length === 0 ? (
        <EmptyState title="No categories configured" description="Create your first category above." />
      ) : (
        <>
          {/* ── Mobile cards ─────────────────────────── */}
          <div className="space-y-3 md:hidden">
            {categories.map((c, i) => (
              <motion.div
                key={c.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: i * 0.03 }}
                className="perspective-800"
              >
                <div
                  className={`card-3d relative overflow-hidden rounded-2xl border border-border bg-surface p-4 shadow-soft ${
                    c.active ? 'rail-left-brand' : 'rail-left-warn'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-ink-900">{c.name}</p>
                      <p className="mt-0.5 text-xs text-ink-500">{c.description || '—'}</p>
                    </div>
                    <span
                      className={`shrink-0 inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                        c.active
                          ? 'border-accent-200/80 bg-accent-50 text-accent-700'
                          : 'border-ink-200/80 bg-ink-100 text-ink-600'
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${c.active ? 'bg-accent-500' : 'bg-ink-400'}`}
                        aria-hidden="true"
                      />
                      {c.active ? 'Active' : 'Inactive'}
                    </span>
                  </div>

                  <p className="mt-2 text-xs text-ink-400 tabular-nums">
                    Created {formatDate(c.createdAt)}
                  </p>

                  <div className="mt-3 flex items-center gap-2 border-t border-border pt-3">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCat(c);
                        setName(c.name);
                        setDescription(c.description);
                      }}
                      className="btn btn-outline min-h-[44px] flex-1 px-3 py-2 text-xs"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void toggleActive(c)}
                      className="btn btn-outline min-h-[44px] flex-1 px-3 py-2 text-xs"
                    >
                      <Power className="h-3.5 w-3.5" aria-hidden="true" />
                      {c.active ? 'Disable' : 'Enable'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(c)}
                      aria-label={`Delete ${c.name}`}
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-danger-200 bg-danger-50 px-3 py-2 text-xs font-semibold text-danger-700 transition-colors hover:bg-danger-100"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>

          {/* ── Desktop table ────────────────────────── */}
          <div className="hidden overflow-hidden rounded-2xl border border-border bg-surface shadow-card md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-gradient-to-r from-indigo-50 via-surface to-brand-50 text-xs font-semibold uppercase tracking-wider text-ink-500">
                  <tr>
                    <th className="px-4 py-3.5">Category</th>
                    <th className="px-4 py-3.5">Description</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5">Created</th>
                    <th className="px-4 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {categories.map((c, i) => (
                    <motion.tr
                      key={c.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ duration: 0.25, delay: i * 0.02 }}
                      className={`group transition-colors hover:bg-ink-50 ${
                        c.active ? 'rail-left-brand' : 'rail-left-warn'
                      }`}
                    >
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <span className="inline-flex items-center gap-2 font-semibold text-ink-900">
                          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-royal text-white shadow-soft">
                            <Tag className="h-3.5 w-3.5" aria-hidden="true" />
                          </span>
                          {c.name}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-ink-600 text-pretty">
                        {c.description || '—'}
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                            c.active
                              ? 'border-accent-200/80 bg-accent-50 text-accent-700'
                              : 'border-ink-200/80 bg-ink-100 text-ink-600'
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${c.active ? 'bg-accent-500' : 'bg-ink-400'}`}
                            aria-hidden="true"
                          />
                          {c.active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-xs text-ink-500 tabular-nums">
                        {formatDate(c.createdAt)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-right space-x-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCat(c);
                            setName(c.name);
                            setDescription(c.description);
                          }}
                          className="rounded-lg border border-border bg-surface px-2.5 py-1 text-xs font-semibold text-ink-700 transition-colors hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => void toggleActive(c)}
                          className="rounded-lg border border-border bg-surface px-2.5 py-1 text-xs font-semibold text-ink-700 transition-colors hover:border-warn-300 hover:bg-warn-50 hover:text-warn-700"
                        >
                          {c.active ? 'Disable' : 'Enable'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(c)}
                          aria-label={`Delete ${c.name}`}
                          className="inline-flex items-center rounded-lg border border-danger-200 bg-danger-50 px-2 py-1 text-xs font-semibold text-danger-700 transition-colors hover:bg-danger-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Category"
        description={`Delete category "${deleteTarget?.name}"? Categories referenced by existing reports cannot be deleted.`}
        confirmLabel="Delete"
        destructive
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </DashboardLayout>
  );
}