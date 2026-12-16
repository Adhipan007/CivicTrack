import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Search } from 'lucide-react';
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
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md bg-blue-700 px-3.5 sm:px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">Add Staff Account</span>
          <span className="sm:hidden">Add Staff</span>
        </button>
      }
    >
      {error && <ErrorBanner message={error} onRetry={() => void load()} />}

      {showCreate && (
        <form
          onSubmit={handleCreateStaff}
          className="rounded-lg border border-slate-200 bg-white p-5 sm:p-6 space-y-4"
        >
          <h2 className="font-display text-base font-semibold text-slate-900">
            Create Municipal Staff / Admin Account
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="staff-name" className="block text-xs font-medium text-slate-700">
                Full name
              </label>
              <input
                id="staff-name"
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="staff-email" className="block text-xs font-medium text-slate-700">
                Email address
              </label>
              <input
                id="staff-email"
                type="email"
                required
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="staff-phone" className="block text-xs font-medium text-slate-700">
                Phone
              </label>
              <input
                id="staff-phone"
                type="tel"
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="staff-password" className="block text-xs font-medium text-slate-700">
                Temporary password (min 8 chars)
              </label>
              <input
                id="staff-password"
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="staff-role" className="block text-xs font-medium text-slate-700">
                Role
              </label>
              <select
                id="staff-role"
                value={newRole}
                onChange={(e) => setNewRole(e.target.value as UserRole)}
                className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="STAFF">STAFF</option>
                <option value="ADMIN">ADMIN</option>
              </select>
            </div>
          </div>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="min-h-[44px] rounded-md border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={createBusy}
              className="min-h-[44px] rounded-md bg-blue-700 px-4 py-2 text-xs font-medium text-white hover:bg-blue-800 disabled:opacity-60"
            >
              {createBusy ? 'Creating...' : 'Create Account'}
            </button>
          </div>
        </form>
      )}

      {editingUser && (
        <form
          onSubmit={handleEditSave}
          className="rounded-lg border border-blue-200 bg-white p-5 sm:p-6 space-y-4"
        >
          <h2 className="font-display text-base font-semibold text-slate-900">
            Edit Account: {editingUser.email}
          </h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="edit-user-name" className="block text-xs font-medium text-slate-700">
                Full name
              </label>
              <input
                id="edit-user-name"
                type="text"
                required
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="edit-user-phone" className="block text-xs font-medium text-slate-700">
                Phone
              </label>
              <input
                id="edit-user-phone"
                type="tel"
                value={editPhone}
                onChange={(e) => setEditPhone(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="edit-user-role" className="block text-xs font-medium text-slate-700">
                Role
              </label>
              <select
                id="edit-user-role"
                value={editRole}
                disabled={currentUser?.id === editingUser.id}
                onChange={(e) => setEditRole(e.target.value as UserRole)}
                className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-50"
              >
                <option value="RESIDENT">RESIDENT</option>
                <option value="STAFF">STAFF</option>
                <option value="ADMIN">ADMIN</option>
              </select>
            </div>
          </div>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => setEditingUser(null)}
              className="min-h-[44px] rounded-md border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={editBusy}
              className="min-h-[44px] rounded-md bg-blue-700 px-4 py-2 text-xs font-medium text-white hover:bg-blue-800 disabled:opacity-60"
            >
              {editBusy ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:flex lg:items-center">
        <div className="relative sm:col-span-2 lg:flex-1 lg:min-w-56">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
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
            className="min-h-[44px] w-full rounded-md border border-slate-300 py-2 pl-9 pr-3 text-sm"
          />
        </div>
        {!staffOnly && (
          <select
            aria-label="Filter by role"
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setPage(0);
            }}
            className="min-h-[44px] w-full lg:w-auto rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700"
          >
            <option value="">All Roles</option>
            <option value="RESIDENT">Residents</option>
            <option value="STAFF">Staff</option>
            <option value="ADMIN">Admins</option>
          </select>
        )}
        <select
          aria-label="Filter by account status"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(0);
          }}
          className="min-h-[44px] w-full lg:w-auto rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700"
        >
          <option value="">All Statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Inactive</option>
        </select>
      </div>

      {loading ? (
        <TableSkeleton rows={5} />
      ) : users.length === 0 ? (
        <EmptyState title="No accounts found" description="Try adjusting your search or role filters." />
      ) : (
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          {/* Mobile card list */}
          <div className="divide-y divide-slate-200 md:hidden">
            {users.map((u) => {
              const isSelf = currentUser?.id === u.id;
              return (
                <div key={u.id} className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-medium text-slate-900 truncate">{u.fullName}</p>
                      <p className="text-xs text-slate-500 break-all">{u.email}</p>
                    </div>
                    <span
                      className={`shrink-0 inline-flex rounded-md border px-2 py-0.5 text-xs font-medium ${
                        u.accountStatus === 'ACTIVE'
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                          : 'border-slate-200 bg-slate-100 text-slate-600'
                      }`}
                    >
                      {u.accountStatus}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
                    <span className="font-medium text-slate-800">{u.role}</span>
                    <span>·</span>
                    <span>{u.phone || 'No phone'}</span>
                    <span>·</span>
                    <span className="tabular-nums">{formatDate(u.createdAt)}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => startEdit(u)}
                      className="min-h-[44px] flex-1 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Edit
                    </button>
                    {!isSelf && (
                      <button
                        type="button"
                        onClick={() => setToggleTarget(u)}
                        className="min-h-[44px] flex-1 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        {u.accountStatus === 'ACTIVE' ? 'Deactivate' : 'Activate'}
                      </button>
                    )}
                    {!isSelf && (
                      <button
                        type="button"
                        aria-label={`Delete ${u.fullName}`}
                        onClick={() => setDeleteTarget(u)}
                        className="min-h-[44px] flex-1 rounded-md border border-red-200 bg-white px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-50"
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                <tr>
                  <th className="px-4 py-3">Name &amp; Email</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Created</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {users.map((u) => {
                  const isSelf = currentUser?.id === u.id;
                  return (
                    <tr key={u.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-900">{u.fullName}</p>
                        <p className="text-xs text-slate-500">{u.email}</p>
                      </td>
                      <td className="px-4 py-3 text-xs font-medium text-slate-700">{u.role}</td>
                      <td className="px-4 py-3 text-xs text-slate-600">{u.phone || '—'}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-md border px-2 py-0.5 text-xs font-medium ${
                            u.accountStatus === 'ACTIVE'
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                              : 'border-slate-200 bg-slate-100 text-slate-600'
                          }`}
                        >
                          {u.accountStatus}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500 tabular-nums">
                        {formatDate(u.createdAt)}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap space-x-2">
                        <button
                          type="button"
                          onClick={() => startEdit(u)}
                          className="rounded-md border border-slate-300 bg-white px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          Edit
                        </button>
                        {!isSelf && (
                          <button
                            type="button"
                            onClick={() => setToggleTarget(u)}
                            className="rounded-md border border-slate-300 bg-white px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            {u.accountStatus === 'ACTIVE' ? 'Deactivate' : 'Activate'}
                          </button>
                        )}
                        {!isSelf && (
                          <button
                            type="button"
                            aria-label={`Delete ${u.fullName}`}
                            onClick={() => setDeleteTarget(u)}
                            className="rounded-md border border-red-200 bg-white px-3 py-1 text-xs font-medium text-red-700 hover:bg-red-50"
                          >
                            Delete
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col gap-3 border-t border-slate-200 px-4 py-3 text-xs text-slate-600 sm:flex-row sm:items-center sm:justify-between">
            <span className="tabular-nums">
              Showing {users.length} of {totalElements} accounts
            </span>
            <div className="flex items-center justify-between gap-2 sm:justify-end">
              <button
                type="button"
                disabled={page === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                className="min-h-[44px] rounded border border-slate-300 px-3.5 py-2 hover:bg-slate-50 disabled:opacity-50"
              >
                Previous
              </button>
              <span className="tabular-nums">
                Page {page + 1} of {totalPages}
              </span>
              <button
                type="button"
                disabled={page + 1 >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="min-h-[44px] rounded border border-slate-300 px-3.5 py-2 hover:bg-slate-50 disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        </div>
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
