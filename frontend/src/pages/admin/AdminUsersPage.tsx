import React, { useCallback, useEffect, useState } from 'react';
import {
  Plus,
  Search,
  Pencil,
  Power,
  Trash2,
  UserPlus,
  Users,
  Shield,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  UserCheck,
  ListFilter,
} from 'lucide-react';
import { motion } from 'motion/react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { ConfirmModal } from '../../components/ConfirmModal';
import { EmptyState, ErrorBanner, TableSkeleton } from '../../components/FeedbackStates';
import { useAuth } from '../../context/AuthContext';
import { UserDTO, UserRole } from '../../shared/civicDomain';
import { userService } from '../../services/civicService';
import { extractApiError } from '../../services/api';
import { formatDate } from '../../utils/format';

export function AdminUsersPage({ staffOnly = false }: { staffOnly?: boolean }) {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<UserDTO[]>([]);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState(staffOnly ? 'STAFF' : '');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Create Staff Form
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState<UserRole>('STAFF');
  const [createBusy, setCreateBusy] = useState(false);

  // Edit User Form
  const [editingUser, setEditingUser] = useState<UserDTO | null>(null);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editRole, setEditRole] = useState<UserRole>('STAFF');
  const [editBusy, setEditBusy] = useState(false);

  // Status toggle confirmation
  const [toggleTarget, setToggleTarget] = useState<UserDTO | null>(null);
  const [toggleBusy, setToggleBusy] = useState(false);

  // Permanent deletion confirmation
  const [deleteTarget, setDeleteTarget] = useState<UserDTO | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await userService.list({
        role: staffOnly ? 'STAFF' : roleFilter || undefined,
        status: statusFilter || undefined,
        search: search.trim() || undefined,
        page,
        size: 15,
      });
      setUsers(res.content);
      setTotalPages(res.totalPages);
      setTotalElements(res.totalElements);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load accounts.').message);
    } finally {
      setLoading(false);
    }
  }, [staffOnly, roleFilter, statusFilter, search, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateBusy(true);
    setError(null);
    try {
      await userService.createStaff({
        fullName: newName.trim(),
        email: newEmail.trim(),
        phone: newPhone.trim(),
        password: newPassword,
        role: newRole,
      });
      setShowCreate(false);
      setNewName('');
      setNewEmail('');
      setNewPhone('');
      setNewPassword('');
      setPage(0);
      await load();
    } catch (err) {
      setError(extractApiError(err, 'Failed to create account.').message);
    } finally {
      setCreateBusy(false);
    }
  };

  const startEdit = (target: UserDTO) => {
    setShowCreate(false);
    setEditingUser(target);
    setEditName(target.fullName);
    setEditPhone(target.phone || '');
    setEditRole(target.role);
  };

  const handleEditSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser || !editName.trim()) return;
    setEditBusy(true);
    setError(null);
    try {
      await userService.update(editingUser.id, {
        fullName: editName.trim(),
        phone: editPhone.trim(),
        role: editRole,
      });
      setEditingUser(null);
      await load();
    } catch (err) {
      setError(extractApiError(err, 'Failed to update account.').message);
    } finally {
      setEditBusy(false);
    }
  };

  const handleToggleStatus = async () => {
    if (!toggleTarget) return;
    setToggleBusy(true);
    setError(null);
    try {
      const next = toggleTarget.accountStatus === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
      await userService.updateStatus(toggleTarget.id, next);
      setToggleTarget(null);
      await load();
    } catch (err) {
      setError(extractApiError(err, 'Failed to update account status.').message);
      setToggleTarget(null);
    } finally {
      setToggleBusy(false);
    }
  };

  const handleDeleteUser = async () => {
    if (!deleteTarget) return;
    setDeleteBusy(true);
    setError(null);
    try {
      await userService.remove(deleteTarget.id);
      setDeleteTarget(null);
      await load();
    } catch (err) {
      setError(extractApiError(err, 'Failed to delete user account.').message);
      setDeleteTarget(null);
    } finally {
      setDeleteBusy(false);
    }
  };

  const roleIcon = (role: string) => {
    switch (role) {
      case 'ADMIN':
        return ShieldCheck;
      case 'STAFF':
        return Shield;
      default:
        return UserCheck;
    }
  };

  return (
    <DashboardLayout
      title={staffOnly ? 'Staff Accounts' : 'User Management'}
      breadcrumb={staffOnly ? 'Admin Console / Staff Accounts' : 'Admin Console / Users'}
      primaryAction={
        <button
          type="button"
          onClick={() => {
            setEditingUser(null);
            setShowCreate((v) => !v);
          }}
          className="btn btn-primary min-h-[44px] px-3.5 py-2 text-sm whitespace-nowrap shrink-0 sm:px-4"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">Add Staff Account</span>
          <span className="sm:hidden">Add Staff</span>
        </button>
      }
    >
      {error && <ErrorBanner message={error} onRetry={() => void load()} />}

      {/* ── Create form ─────────────────────────────────── */}
      {showCreate && (
        <motion.form
          onSubmit={handleCreateStaff}
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="relative overflow-hidden rounded-2xl border border-border p-5 shadow-soft sm:p-6 space-y-4"
        >
          <div aria-hidden="true" className="absolute inset-0 bg-mesh-royal" />
          <div aria-hidden="true" className="absolute inset-0 bg-grid opacity-30" />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-indigo-400/40 blur-3xl animate-drift-blob"
          />

          <div className="relative flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-royal text-white shadow-glow">
              <UserPlus className="h-4 w-4" aria-hidden="true" />
            </span>
            <h2 className="font-display text-base font-semibold tracking-tight text-ink-900">
              Create Municipal Staff / Admin Account
            </h2>
          </div>

          <div className="relative grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="staff-name" className="block text-xs font-semibold text-ink-700">
                Full name
              </label>
              <input
                id="staff-name"
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="input mt-1.5"
              />
            </div>
            <div>
              <label htmlFor="staff-email" className="block text-xs font-semibold text-ink-700">
                Email address
              </label>
              <input
                id="staff-email"
                type="email"
                required
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                className="input mt-1.5"
              />
            </div>
            <div>
              <label htmlFor="staff-phone" className="block text-xs font-semibold text-ink-700">
                Phone
              </label>
              <input
                id="staff-phone"
                type="tel"
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
                className="input mt-1.5"
              />
            </div>
            <div>
              <label htmlFor="staff-password" className="block text-xs font-semibold text-ink-700">
                Temporary password (min 8 chars)
              </label>
              <input
                id="staff-password"
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="input mt-1.5"
              />
            </div>
            <div>
              <label htmlFor="staff-role" className="block text-xs font-semibold text-ink-700">
                Role
              </label>
              <select
                id="staff-role"
                value={newRole}
                onChange={(e) => setNewRole(e.target.value as UserRole)}
                className="input mt-1.5 appearance-none pr-8"
              >
                <option value="STAFF">STAFF</option>
                <option value="ADMIN">ADMIN</option>
              </select>
            </div>
          </div>

          <div className="relative flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="btn btn-outline min-h-[44px] px-4 py-2 text-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={createBusy}
              className="btn btn-primary min-h-[44px] px-4 py-2 text-xs"
            >
              {createBusy ? 'Creating...' : 'Create Account'}
            </button>
          </div>
        </motion.form>
      )}

      {/* ── Edit form ───────────────────────────────────── */}
      {editingUser && (
        <motion.form
          onSubmit={handleEditSave}
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="relative overflow-hidden rounded-2xl border border-brand-200 bg-surface p-5 shadow-soft sm:p-6 space-y-4"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-brand-200/40 blur-3xl"
          />
          <div className="relative flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-royal text-white shadow-glow">
              <Pencil className="h-4 w-4" aria-hidden="true" />
            </span>
            <h2 className="font-display text-base font-semibold tracking-tight text-ink-900">
              Edit Account: {editingUser.email}
            </h2>
          </div>

          <div className="relative grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="edit-user-name" className="block text-xs font-semibold text-ink-700">
                Full name
              </label>
              <input
                id="edit-user-name"
                type="text"
                required
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="input mt-1.5"
              />
            </div>
            <div>
              <label htmlFor="edit-user-phone" className="block text-xs font-semibold text-ink-700">
                Phone
              </label>
              <input
                id="edit-user-phone"
                type="tel"
                value={editPhone}
                onChange={(e) => setEditPhone(e.target.value)}
                className="input mt-1.5"
              />
            </div>
            <div>
              <label htmlFor="edit-user-role" className="block text-xs font-semibold text-ink-700">
                Role
              </label>
              <select
                id="edit-user-role"
                value={editRole}
                disabled={currentUser?.id === editingUser.id}
                onChange={(e) => setEditRole(e.target.value as UserRole)}
                className="input mt-1.5 appearance-none pr-8 disabled:bg-ink-50"
              >
                <option value="RESIDENT">RESIDENT</option>
                <option value="STAFF">STAFF</option>
                <option value="ADMIN">ADMIN</option>
              </select>
            </div>
          </div>

          <div className="relative flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => setEditingUser(null)}
              className="btn btn-outline min-h-[44px] px-4 py-2 text-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={editBusy}
              className="btn btn-primary min-h-[44px] px-4 py-2 text-xs"
            >
              {editBusy ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </motion.form>
      )}

      {/* ── Filters ─────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="relative overflow-hidden rounded-2xl border border-border p-4 shadow-soft"
      >
        <div aria-hidden="true" className="absolute inset-0 bg-mesh-royal" />
        <div aria-hidden="true" className="absolute inset-0 bg-grid opacity-30" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-indigo-400/40 blur-3xl animate-drift-blob"
        />

        <div className="relative grid grid-cols-1 gap-3 sm:grid-cols-2 lg:flex lg:items-center">
          <div className="relative sm:col-span-2 lg:min-w-56 lg:flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search accounts"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(0);
              }}
              placeholder="Search by name, email, or phone..."
              className="input pl-9"
            />
          </div>

          {!staffOnly && (
            <div className="relative lg:w-44">
              <Users
                className="pointer-events-none absolute left-3 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-ink-400"
                aria-hidden="true"
              />
              <select
                aria-label="Filter by role"
                value={roleFilter}
                onChange={(e) => {
                  setRoleFilter(e.target.value);
                  setPage(0);
                }}
                className="input appearance-none pl-9 pr-8 text-sm"
              >
                <option value="">All Roles</option>
                <option value="RESIDENT">Residents</option>
                <option value="STAFF">Staff</option>
                <option value="ADMIN">Admins</option>
              </select>
            </div>
          )}

          <div className="relative lg:w-44">
            <ListFilter
              className="pointer-events-none absolute left-3 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-ink-400"
              aria-hidden="true"
            />
            <select
              aria-label="Filter by account status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(0);
              }}
              className="input appearance-none pl-9 pr-8 text-sm"
            >
              <option value="">All Statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
            </select>
          </div>
        </div>
      </motion.div>

      {loading ? (
        <TableSkeleton rows={5} />
      ) : users.length === 0 ? (
        <EmptyState title="No accounts found" description="Try adjusting your search or role filters." />
      ) : (
        <>
          {/* ── Mobile cards ─────────────────────────── */}
          <div className="space-y-3 md:hidden">
            {users.map((u, i) => {
              const isSelf = currentUser?.id === u.id;
              const RoleIcon = roleIcon(u.role);
              return (
                <motion.div
                  key={u.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: i * 0.03 }}
                  className="perspective-800"
                >
                  <div
                    className={`card-3d relative overflow-hidden rounded-2xl border border-border bg-surface p-4 shadow-soft ${
                      u.accountStatus === 'ACTIVE' ? 'rail-left-accent' : 'rail-left-warn'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-royal text-sm font-bold text-white shadow-glow">
                          {u.fullName.slice(0, 1).toUpperCase()}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-ink-900">{u.fullName}</p>
                          <p className="text-xs text-ink-500 break-all">{u.email}</p>
                        </div>
                      </div>
                      <span
                        className={`shrink-0 inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                          u.accountStatus === 'ACTIVE'
                            ? 'border-accent-200/80 bg-accent-50 text-accent-700'
                            : 'border-ink-200/80 bg-ink-100 text-ink-600'
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            u.accountStatus === 'ACTIVE' ? 'bg-accent-500' : 'bg-ink-400'
                          }`}
                          aria-hidden="true"
                        />
                        {u.accountStatus}
                      </span>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                      <span className="inline-flex items-center gap-1 rounded-md bg-indigo-50 px-2 py-0.5 font-semibold text-indigo-700">
                        <RoleIcon className="h-3 w-3" aria-hidden="true" />
                        {u.role}
                      </span>
                      <span className="text-ink-500">{u.phone || 'No phone'}</span>
                      <span className="text-ink-300">·</span>
                      <span className="text-ink-500 tabular-nums">{formatDate(u.createdAt)}</span>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border pt-3">
                      <button
                        type="button"
                        onClick={() => startEdit(u)}
                        className="btn btn-outline min-h-[44px] flex-1 px-3 py-2 text-xs"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        Edit
                      </button>
                      {!isSelf && (
                        <button
                          type="button"
                          onClick={() => setToggleTarget(u)}
                          className="btn btn-outline min-h-[44px] flex-1 px-3 py-2 text-xs"
                        >
                          <Power className="h-3.5 w-3.5" aria-hidden="true" />
                          {u.accountStatus === 'ACTIVE' ? 'Deactivate' : 'Activate'}
                        </button>
                      )}
                      {!isSelf && (
                        <button
                          type="button"
                          aria-label={`Delete ${u.fullName}`}
                          onClick={() => setDeleteTarget(u)}
                          className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1 rounded-xl border border-danger-200 bg-danger-50 px-3 py-2 text-xs font-semibold text-danger-700 transition-colors hover:bg-danger-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Delete
                        </button>
                      )}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* ── Desktop table ────────────────────────── */}
          <div className="hidden overflow-hidden rounded-2xl border border-border bg-surface shadow-card md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-gradient-to-r from-indigo-50 via-surface to-brand-50 text-xs font-semibold uppercase tracking-wider text-ink-500">
                  <tr>
                    <th className="px-4 py-3.5">Name &amp; Email</th>
                    <th className="px-4 py-3.5">Role</th>
                    <th className="px-4 py-3.5">Phone</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5">Created</th>
                    <th className="px-4 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {users.map((u, i) => {
                    const isSelf = currentUser?.id === u.id;
                    const RoleIcon = roleIcon(u.role);
                    return (
                      <motion.tr
                        key={u.id}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ duration: 0.25, delay: i * 0.02 }}
                        className={`group transition-colors hover:bg-ink-50 ${
                          u.accountStatus === 'ACTIVE' ? 'rail-left-accent' : 'rail-left-warn'
                        }`}
                      >
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-2.5">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-royal text-xs font-bold text-white shadow-soft">
                              {u.fullName.slice(0, 1).toUpperCase()}
                            </span>
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-ink-900">{u.fullName}</p>
                              <p className="truncate text-xs text-ink-500">{u.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <span className="inline-flex items-center gap-1 rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700 whitespace-nowrap">
                            <RoleIcon className="h-3 w-3" aria-hidden="true" />
                            {u.role}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-xs text-ink-600">{u.phone || '—'}</td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                              u.accountStatus === 'ACTIVE'
                                ? 'border-accent-200/80 bg-accent-50 text-accent-700'
                                : 'border-ink-200/80 bg-ink-100 text-ink-600'
                            }`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                u.accountStatus === 'ACTIVE' ? 'bg-accent-500' : 'bg-ink-400'
                              }`}
                              aria-hidden="true"
                            />
                            {u.accountStatus}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-xs text-ink-500 tabular-nums whitespace-nowrap">
                          {formatDate(u.createdAt)}
                        </td>
                        <td className="px-4 py-3.5 text-right whitespace-nowrap space-x-1.5">
                          <button
                            type="button"
                            onClick={() => startEdit(u)}
                            className="rounded-lg border border-border bg-surface px-2.5 py-1 text-xs font-semibold text-ink-700 transition-colors hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700"
                          >
                            Edit
                          </button>
                          {!isSelf && (
                            <button
                              type="button"
                              onClick={() => setToggleTarget(u)}
                              className="rounded-lg border border-border bg-surface px-2.5 py-1 text-xs font-semibold text-ink-700 transition-colors hover:border-warn-300 hover:bg-warn-50 hover:text-warn-700"
                            >
                              {u.accountStatus === 'ACTIVE' ? 'Deactivate' : 'Activate'}
                            </button>
                          )}
                          {!isSelf && (
                            <button
                              type="button"
                              aria-label={`Delete ${u.fullName}`}
                              onClick={() => setDeleteTarget(u)}
                              className="rounded-lg border border-danger-200 bg-danger-50 px-2.5 py-1 text-xs font-semibold text-danger-700 transition-colors hover:bg-danger-100"
                            >
                              Delete
                            </button>
                          )}
                        </td>
                      </motion.tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex flex-col gap-3 border-t border-border bg-gradient-to-r from-surface via-ink-50/60 to-surface px-4 py-3 text-xs text-ink-600 sm:flex-row sm:items-center sm:justify-between">
              <span className="inline-flex items-center gap-2 tabular-nums">
                <Sparkles className="h-3.5 w-3.5 text-indigo-500" aria-hidden="true" />
                Showing <strong className="text-ink-900">{users.length}</strong> of{' '}
                <strong className="text-ink-900">{totalElements}</strong> accounts
              </span>
              <div className="flex items-center justify-between gap-2 sm:justify-end">
                <button
                  type="button"
                  disabled={page === 0}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  className="btn btn-outline min-h-[40px] px-3 py-1.5 text-xs disabled:opacity-50"
                >
                  <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  Previous
                </button>
                <span className="rounded-full bg-ink-100 px-2.5 py-1 font-semibold text-ink-700 tabular-nums">
                  Page {page + 1} of {totalPages}
                </span>
                <button
                  type="button"
                  disabled={page + 1 >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="btn btn-outline min-h-[40px] px-3 py-1.5 text-xs disabled:opacity-50"
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>

          {/* Mobile pagination below cards */}
          <div className="flex flex-col gap-3 rounded-2xl border border-border bg-gradient-to-r from-surface via-ink-50/60 to-surface px-4 py-3 text-xs text-ink-600 shadow-soft sm:flex-row sm:items-center sm:justify-between md:hidden">
            <span className="tabular-nums">
              Showing <strong className="text-ink-900">{users.length}</strong> of{' '}
              <strong className="text-ink-900">{totalElements}</strong> accounts
            </span>
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                disabled={page === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                className="btn btn-outline min-h-[44px] px-3.5 py-2 text-xs disabled:opacity-50"
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Previous
              </button>
              <span className="rounded-full bg-ink-100 px-2.5 py-1 font-semibold text-ink-700 tabular-nums">
                Page {page + 1} of {totalPages}
              </span>
              <button
                type="button"
                disabled={page + 1 >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="btn btn-outline min-h-[44px] px-3.5 py-2 text-xs disabled:opacity-50"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </>
      )}

      <ConfirmModal
        open={Boolean(toggleTarget)}
        title={
          toggleTarget?.accountStatus === 'ACTIVE' ? 'Deactivate Account' : 'Activate Account'
        }
        description={
          toggleTarget?.accountStatus === 'ACTIVE'
            ? `Deactivating ${toggleTarget.fullName} will prevent them from signing in until reactivated.`
            : `Reactivate access for ${toggleTarget?.fullName}?`
        }
        confirmLabel={toggleTarget?.accountStatus === 'ACTIVE' ? 'Deactivate' : 'Activate'}
        destructive={toggleTarget?.accountStatus === 'ACTIVE'}
        busy={toggleBusy}
        onConfirm={() => void handleToggleStatus()}
        onCancel={() => setToggleTarget(null)}
      />

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Permanently Delete Account"
        description={
          deleteTarget
            ? `Permanently delete ${deleteTarget.fullName} (${deleteTarget.email})? This removes their account, revokes active sessions, unassigns any open reports assigned to them, and frees the email for future resident registration. Historical report logs remain preserved.`
            : ''
        }
        confirmLabel="Delete Permanently"
        destructive
        busy={deleteBusy}
        onConfirm={() => void handleDeleteUser()}
        onCancel={() => setDeleteTarget(null)}
      />
    </DashboardLayout>
  );
}