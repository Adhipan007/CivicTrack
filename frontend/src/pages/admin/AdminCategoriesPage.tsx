import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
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

      <form
        onSubmit={handleSave}
        className="rounded-lg border border-slate-200 bg-white p-5 space-y-4"
      >
        <h2 className="font-display text-base font-semibold text-slate-900">
          {editingCat ? `Edit Category: ${editingCat.name}` : 'Add Issue Category'}
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="cat-name" className="block text-xs font-medium text-slate-700">
              Category name
            </label>
            <input
              id="cat-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Sidewalk Accessibility"
              className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="cat-desc" className="block text-xs font-medium text-slate-700">
              Description
            </label>
            <input
              id="cat-desc"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short guidance shown to residents"
              className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          {editingCat && (
            <button
              type="button"
              onClick={() => {
                setEditingCat(null);
                setName('');
                setDescription('');
              }}
              className="min-h-[44px] rounded-md border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700"
            >
              Cancel Edit
            </button>
          )}
          <button
            type="submit"
            disabled={saving}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-md bg-blue-700 px-4 py-2 text-xs font-medium text-white hover:bg-blue-800 disabled:opacity-60"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{saving ? 'Saving...' : editingCat ? 'Update Category' : 'Add Category'}</span>
          </button>
        </div>
      </form>

      {loading ? (
        <TableSkeleton rows={5} />
      ) : categories.length === 0 ? (
        <EmptyState title="No categories configured" description="Create your first category above." />
      ) : (
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          {/* Mobile card list */}
          <div className="divide-y divide-slate-200 md:hidden">
            {categories.map((c) => (
              <div key={c.id} className="p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-medium text-slate-900">{c.name}</p>
                    <p className="mt-0.5 text-xs text-slate-600">{c.description || '—'}</p>
                  </div>
                  <span
                    className={`shrink-0 inline-flex rounded-md border px-2 py-0.5 text-xs font-medium ${
                      c.active
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                        : 'border-slate-200 bg-slate-100 text-slate-600'
                    }`}
                  >
                    {c.active ? 'Active' : 'Inactive'}
                  </span>
                </div>
                <p className="text-xs text-slate-500 tabular-nums">
                  Created {formatDate(c.createdAt)}
                </p>
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCat(c);
                      setName(c.name);
                      setDescription(c.description);
                    }}
                    className="min-h-[44px] flex-1 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => void toggleActive(c)}
                    className="min-h-[44px] flex-1 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    {c.active ? 'Disable' : 'Enable'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(c)}
                    aria-label={`Delete ${c.name}`}
                    className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-100"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                <tr>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Description</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Created</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {categories.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-900 whitespace-nowrap">
                      {c.name}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">{c.description || '—'}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-md border px-2 py-0.5 text-xs font-medium ${
                          c.active
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                            : 'border-slate-200 bg-slate-100 text-slate-600'
                        }`}
                      >
                        {c.active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500 tabular-nums whitespace-nowrap">
                      {formatDate(c.createdAt)}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap space-x-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCat(c);
                          setName(c.name);
                          setDescription(c.description);
                        }}
                        className="rounded border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => void toggleActive(c)}
                        className="rounded border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        {c.active ? 'Disable' : 'Enable'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(c)}
                        aria-label={`Delete ${c.name}`}
                        className="inline-flex items-center rounded border border-red-200 bg-red-50 px-2 py-1 text-xs font-medium text-red-700 hover:bg-red-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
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
