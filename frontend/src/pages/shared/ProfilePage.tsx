import React, { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { ErrorBanner } from '../../components/FeedbackStates';
import { useAuth } from '../../context/AuthContext';
import { authService } from '../../services/civicService';
import { extractApiError } from '../../services/api';
import { formatDate } from '../../utils/format';

export function ProfilePage() {
  const { user, setUserDirect } = useAuth();
  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const updated = await authService.updateProfile({
        fullName: fullName.trim(),
        phone: phone.trim(),
        currentPassword: currentPassword || undefined,
        newPassword: newPassword || undefined,
      });
      setUserDirect(updated);
      setCurrentPassword('');
      setNewPassword('');
      setSuccessMsg('Your profile settings have been updated.');
    } catch (err) {
      setError(extractApiError(err, 'Failed to update profile.').message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout title="My Profile" breadcrumb="Account / Profile Settings">
      <div className="mx-auto max-w-2xl space-y-6">
        {error && <ErrorBanner message={error} />}
        {successMsg && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleSave} className="rounded-lg border border-slate-200 bg-white p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Account Information
              </h2>
              <p className="text-xs text-slate-500">
                Role: {user?.role} · Member since {formatDate(user?.createdAt)}
              </p>
            </div>
            <span className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700">
              {user?.accountStatus}
            </span>
          </div>

          <div>
            <label htmlFor="prof-email" className="block text-sm font-medium text-slate-700">
              Email address
            </label>
            <input
              id="prof-email"
              type="email"
              disabled
              value={user?.email ?? ''}
              className="mt-1.5 min-h-[44px] w-full rounded-md border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-500"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="prof-name" className="block text-sm font-medium text-slate-700">
                Full name
              </label>
              <input
                id="prof-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-md border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="prof-phone" className="block text-sm font-medium text-slate-700">
                Phone number
              </label>
              <input
                id="prof-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-md border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="border-t border-slate-200 pt-5 space-y-4">
            <h3 className="font-display text-sm font-semibold text-slate-900">
              Change Password <span className="font-normal text-slate-500">(optional)</span>
            </h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="prof-cur-pw" className="block text-xs font-medium text-slate-700">
                  Current password
                </label>
                <input
                  id="prof-cur-pw"
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="prof-new-pw" className="block text-xs font-medium text-slate-700">
                  New password
                </label>
                <input
                  id="prof-new-pw"
                  type="password"
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end border-t border-slate-200 pt-4">
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] w-full sm:w-auto rounded-md bg-blue-700 px-5 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
}
