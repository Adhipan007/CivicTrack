import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ShieldCheck,
  Sparkles,
  UserPlus,
  CheckCircle2,
  Mail,
  Lock,
  Phone,
} from 'lucide-react';
import { motion } from 'motion/react';
import { BrandMark } from '../../components/BrandMark';
import { useAuth } from '../../context/AuthContext';
import { extractApiError } from '../../services/api';
import { REGISTRATION_SUCCESS_MESSAGE, getPostRegistrationTarget } from '../../shared/civicDomain';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const localErrors: Record<string, string> = {};
    if (fullName.trim().length < 2) localErrors.fullName = 'Please enter your full name.';
    if (!email.includes('@')) localErrors.email = 'Please enter a valid email address.';
    if (password.length < 8) localErrors.password = 'Password must be at least 8 characters.';
    if (password !== confirmPassword) localErrors.confirmPassword = 'Passwords do not match.';

    if (Object.keys(localErrors).length > 0) {
      setFieldErrors(localErrors);
      setError('Please fix the highlighted fields.');
      return;
    }

    setSubmitting(true);
    setError(null);
    setFieldErrors({});
    try {
      await register({
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        password,
      });
      navigate(getPostRegistrationTarget(), {
        replace: true,
        state: { registrationSuccess: REGISTRATION_SUCCESS_MESSAGE },
      });
    } catch (err) {
      const parsed = extractApiError(err, 'Registration failed.');
      setError(parsed.message);
      setFieldErrors(parsed.fieldErrors);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-bg text-ink-900">
      {/* Backgrounds */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-radial-brand" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-grid opacity-30" />

      <div className="relative mx-auto grid min-h-screen max-w-7xl grid-cols-1 lg:grid-cols-2">
        {/* ── Left brand panel (desktop only) ────────────── */}
        <aside className="relative hidden overflow-hidden lg:flex lg:flex-col lg:justify-between lg:p-10">
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-br from-brand-700 via-brand-600 to-accent-600"
          />
          <div aria-hidden="true" className="absolute inset-0 bg-grid-dark opacity-40" />
          <motion.div
            aria-hidden="true"
            className="absolute -top-24 -left-16 h-80 w-80 rounded-full bg-white/15 blur-3xl"
            animate={{ y: [0, 20, 0], opacity: [0.6, 0.85, 0.6] }}
            transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
          />
          <motion.div
            aria-hidden="true"
            className="absolute -bottom-24 -right-16 h-80 w-80 rounded-full bg-accent-300/40 blur-3xl"
            animate={{ y: [0, -18, 0], opacity: [0.5, 0.75, 0.5] }}
            transition={{ duration: 11, repeat: Infinity, ease: 'easeInOut' }}
          />

          <div className="relative">
            <Link to="/" className="inline-flex items-center gap-2 text-white">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white/15 backdrop-blur">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="font-display text-lg font-bold tracking-tight">CivicTrack</span>
            </Link>
          </div>

          <div className="relative max-w-md">
            <p className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white backdrop-blur">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Join your neighborhood portal
            </p>
            <h2 className="mt-4 font-display text-3xl font-bold leading-tight tracking-tight text-white text-balance">
              Report once. Track every update. See real repairs happen.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-white/80 text-pretty">
              Create your resident account to submit issues with photos, receive status changes,
              and message municipal staff directly inside each report.
            </p>

            <ul className="mt-8 space-y-2.5 text-sm text-white/90">
              {[
                'Submit geolocated photos in under two minutes',
                'Get real-time status and staff updates',
                'Keep a permanent, transparent record',
              ].map((line) => (
                <li key={line} className="flex items-start gap-2.5">
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-accent-300"
                    aria-hidden="true"
                  />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>

          <p className="relative text-xs text-white/70">
            © CivicTrack · Community Issue Reporting &amp; Resolution
          </p>
        </aside>

        {/* ── Right form panel ───────────────────────────── */}
        <main className="flex flex-col justify-center px-4 py-10 sm:px-6 lg:px-10">
          <div className="mx-auto w-full max-w-md">
            {/* Top row */}
            <div className="flex items-center justify-between">
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium text-ink-500 transition-colors hover:bg-ink-100 hover:text-ink-900"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Back to home</span>
              </Link>
              <span className="lg:hidden">
                <BrandMark />
              </span>
            </div>

            {/* Card */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              className="relative mt-6 overflow-hidden rounded-3xl border border-border bg-surface p-6 shadow-card sm:p-8"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-accent-200/40 blur-3xl"
              />

              <div className="relative">
                <div className="flex items-center gap-3">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-accent-600 text-white shadow-glow">
                    <UserPlus className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <h1 className="font-display text-2xl font-bold tracking-tight text-ink-900">
                      Create Resident Account
                    </h1>
                    <p className="mt-0.5 text-sm text-ink-500 text-pretty">
                      Submit neighborhood maintenance issues and receive resolution updates.
                    </p>
                  </div>
                </div>

                {error && (
                  <div
                    role="alert"
                    className="mt-5 flex items-start gap-2.5 rounded-xl border border-danger-200/80 bg-danger-50 p-3 text-sm text-danger-800 animate-fade-up"
                  >
                    <AlertCircle
                      className="mt-0.5 h-4 w-4 shrink-0 text-danger-600"
                      aria-hidden="true"
                    />
                    <span>{error}</span>
                  </div>
                )}

                <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                  {/* Full name */}
                  <div className="animate-fade-up">
                    <label htmlFor="reg-name" className="block text-sm font-medium text-ink-700">
                      Full name
                    </label>
                    <input
                      id="reg-name"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Jordan Taylor"
                      className="input mt-1.5"
                    />
                    {fieldErrors.fullName && (
                      <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-danger-700">
                        <AlertCircle className="h-3 w-3 shrink-0" aria-hidden="true" />
                        {fieldErrors.fullName}
                      </p>
                    )}
                  </div>

                  {/* Email */}
                  <div className="animate-fade-up stagger-1">
                    <label htmlFor="reg-email" className="block text-sm font-medium text-ink-700">
                      Email address
                    </label>
                    <div className="relative">
                      <Mail
                        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400"
                        aria-hidden="true"
                      />
                      <input
                        id="reg-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="jordan@example.com"
                        className="input mt-1.5 pl-9"
                      />
                    </div>
                    {fieldErrors.email && (
                      <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-danger-700">
                        <AlertCircle className="h-3 w-3 shrink-0" aria-hidden="true" />
                        {fieldErrors.email}
                      </p>
                    )}
                  </div>

                  {/* Phone */}
                  <div className="animate-fade-up stagger-2">
                    <label htmlFor="reg-phone" className="block text-sm font-medium text-ink-700">
                      Phone number{' '}
                      <span className="font-normal text-ink-400">(optional)</span>
                    </label>
                    <div className="relative">
                      <Phone
                        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400"
                        aria-hidden="true"
                      />
                      <input
                        id="reg-phone"
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="(555) 234-5678"
                        className="input mt-1.5 pl-9"
                      />
                    </div>
                  </div>

                  {/* Password */}
                  <div className="animate-fade-up stagger-3">
                    <label
                      htmlFor="reg-password"
                      className="block text-sm font-medium text-ink-700"
                    >
                      Password
                    </label>
                    <div className="relative">
                      <Lock
                        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400"
                        aria-hidden="true"
                      />
                      <input
                        id="reg-password"
                        type="password"
                        required
                        minLength={8}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Minimum 8 characters"
                        className="input mt-1.5 pl-9"
                      />
                    </div>
                    {fieldErrors.password ? (
                      <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-danger-700">
                        <AlertCircle className="h-3 w-3 shrink-0" aria-hidden="true" />
                        {fieldErrors.password}
                      </p>
                    ) : (
                      <p className="mt-1.5 text-xs text-ink-400">
                        Use at least 8 characters for a secure password.
                      </p>
                    )}
                  </div>

                  {/* Confirm password */}
                  <div className="animate-fade-up stagger-4">
                    <label htmlFor="reg-confirm" className="block text-sm font-medium text-ink-700">
                      Confirm password
                    </label>
                    <div className="relative">
                      <Lock
                        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400"
                        aria-hidden="true"
                      />
                      <input
                        id="reg-confirm"
                        type="password"
                        required
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Re-enter your password"
                        className="input mt-1.5 pl-9"
                      />
                    </div>
                    {fieldErrors.confirmPassword && (
                      <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-danger-700">
                        <AlertCircle className="h-3 w-3 shrink-0" aria-hidden="true" />
                        {fieldErrors.confirmPassword}
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="btn btn-primary min-h-[48px] w-full animate-fade-up stagger-5 text-sm"
                  >
                    {submitting ? 'Creating account...' : 'Create Resident Account'}
                  </button>
                </form>

                <div className="relative mt-6 flex items-center gap-3">
                  <span aria-hidden="true" className="h-px flex-1 bg-border" />
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">
                    or
                  </span>
                  <span aria-hidden="true" className="h-px flex-1 bg-border" />
                </div>

                <p className="mt-5 text-center text-sm text-ink-500">
                  Already registered?{' '}
                  <Link
                    to="/login"
                    className="font-semibold text-brand-700 transition-colors hover:text-brand-800"
                  >
                    Sign in instead
                  </Link>
                </p>
              </div>
            </motion.div>
          </div>
        </main>
      </div>
    </div>
  );
}