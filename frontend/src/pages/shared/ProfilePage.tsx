import React, { useState } from 'react';
import {
  CheckCircle2,
  Mail,
  User as UserIcon,
  Phone,
  Lock,
  Shield,
  CalendarDays,
  Save,
  Sparkles,
  KeyRound,
  IdCard,
} from 'lucide-react';
import { motion } from 'motion/react';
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

  const roleTone =
    user?.role === 'ADMIN'
      ? 'bg-indigo-50 text-indigo-700'
      : user?.role === 'STAFF'
      ? 'bg-warn-50 text-warn-700'
      : 'bg-brand-50 text-brand-700';

  return (
    <DashboardLayout title="My Profile" breadcrumb="Account / Profile Settings">
      <div className="mx-auto max-w-2xl space-y-6">
        {error && <ErrorBanner message={error} />}
        {successMsg && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-xl border border-accent-200/80 bg-accent-50 px-4 py-3 text-sm text-accent-800 animate-fade-up"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 text-accent-600" aria-hidden="true" />
            <span className="font-medium">{successMsg}</span>
          </div>
        )}

        {/* ── Identity hero ────────────────────────────── */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="relative overflow-hidden rounded-3xl border border-border p-5 shadow-card sm:p-6"
        >
          <div aria-hidden="true" className="absolute inset-0 bg-mesh-cool" />
          <div aria-hidden="true" className="absolute inset-0 bg-grid opacity-30" />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-14 -top-14 h-48 w-48 rounded-full bg-brand-400/40 blur-3xl animate-drift-blob"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-16 -left-12 h-48 w-48 rounded-full bg-accent-400/40 blur-3xl animate-drift-blob"
            style={{ animationDelay: '3s' }}
          />

          <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-brand-emerald text-2xl font-bold text-white shadow-glow">
                {(user?.fullName ?? '?').slice(0, 1).toUpperCase()}
              </span>
              <div className="min-w-0">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/80 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-brand-700 backdrop-blur">
                  <Sparkles className="h-3 w-3" aria-hidden="true" />
                  Account settings
                </span>
                <h2 className="mt-1.5 truncate font-display text-xl font-bold tracking-tight text-ink-900">
                  {user?.fullName}
                </h2>
                <p className="mt-0.5 inline-flex items-center gap-1.5 text-xs text-ink-500">
                  <Mail className="h-3 w-3" aria-hidden="true" />
                  {user?.email}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold uppercase tracking-wider ${roleTone}`}
              >
                <Shield className="h-3 w-3" aria-hidden="true" />
                {user?.role}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold ${
                  user?.accountStatus === 'ACTIVE'
                    ? 'border-accent-200/80 bg-accent-50 text-accent-700'
                    : 'border-ink-200/80 bg-ink-100 text-ink-600'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    user?.accountStatus === 'ACTIVE' ? 'bg-accent-500' : 'bg-ink-400'
                  }`}
                  aria-hidden="true"
                />
                {user?.accountStatus}
              </span>
            </div>
          </div>
        </motion.section>

        {/* ── Form card ────────────────────────────────── */}
        <motion.form
          onSubmit={handleSave}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          className="space-y-6 rounded-3xl border border-border bg-surface p-5 shadow-card sm:p-6"
        >
          {/* Section: account info */}
          <section className="space-y-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                <IdCard className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <h3 className="font-display text-base font-semibold tracking-tight text-ink-900">
                  Account Information
                </h3>
                <p className="inline-flex items-center gap-1.5 text-xs text-ink-500">
                  <CalendarDays className="h-3 w-3" aria-hidden="true" />
                  Member since {formatDate(user?.createdAt)}
                </p>
              </div>
            </div>

            <div>
              <label htmlFor="prof-email" className="block text-sm font-medium text-ink-700">
                Email address
              </label>
              <div className="relative">
                <Mail
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400"
                  aria-hidden="true"
                />
                <input
                  id="prof-email"
                  type="email"
                  disabled
                  value={user?.email ?? ''}
                  className="input mt-1.5 cursor-not-allowed pl-9 opacity-70"
                />
              </div>
              <p className="mt-1 text-xs text-ink-400">
                Email cannot be changed here. Contact an administrator if you need to update it.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="prof-name" className="block text-sm font-medium text-ink-700">
                  Full name
                </label>
                <div className="relative">
                  <UserIcon
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400"
                    aria-hidden="true"
                  />
                  <input
                    id="prof-name"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="input mt-1.5 pl-9"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="prof-phone" className="block text-sm font-medium text-ink-700">
                  Phone number
                </label>
                <div className="relative">
                  <Phone
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400"
                    aria-hidden="true"
                  />
                  <input
                    id="prof-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="input mt-1.5 pl-9"
                  />
                </div>
              </div>
            </div>
          </section>

          <div className="divider" />

          {/* Section: password change */}
          <section className="space-y-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-warn-50 text-warn-600">
                <KeyRound className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <h3 className="font-display text-base font-semibold tracking-tight text-ink-900">
                  Change Password{' '}
                  <span className="font-normal text-ink-400">(optional)</span>
                </h3>
                <p className="text-xs text-ink-500">
                  Leave these fields blank to keep your current password.
                </p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="prof-cur-pw" className="block text-xs font-semibold text-ink-700">
                  Current password
                </label>
                <div className="relative">
                  <Lock
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400"
                    aria-hidden="true"
                  />
                  <input
                    id="prof-cur-pw"
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="input mt-1.5 pl-9"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="prof-new-pw" className="block text-xs font-semibold text-ink-700">
                  New password
                </label>
                <div className="relative">
                  <Lock
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400"
                    aria-hidden="true"
                  />
                  <input
                    id="prof-new-pw"
                    type="password"
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="input mt-1.5 pl-9"
                  />
                </div>
                <p className="mt-1 text-xs text-ink-400">
                  Use at least 8 characters for a secure password.
                </p>
              </div>
            </div>
          </section>

          {/* Actions */}
          <div className="flex justify-end border-t border-border pt-5">
            <button
              type="submit"
              disabled={saving}
              className="btn btn-primary min-h-[48px] w-full px-5 py-2 text-sm sm:w-auto"
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </motion.form>
      </div>
    </DashboardLayout>
  );
}