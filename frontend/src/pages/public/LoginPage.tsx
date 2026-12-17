import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  MailCheck,
  ShieldCheck,
  Clock3,
  Sparkles,
} from 'lucide-react';
import { motion } from 'motion/react';
import { BrandMark } from '../../components/BrandMark';
import { StatusBadge } from '../../components/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { extractApiError } from '../../services/api';
import { LoginChallengeData } from '../../services/civicService';
import { formatCountdownSeconds, isValidOtpCode, sanitizeOtpInput } from '../../shared/civicDomain';
import { getDashboardPathForRole } from '../../utils/format';

export function LoginPage() {
  const { login, verifyLoginOtp, resendLoginOtp } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const locationState = location.state as {
    from?: string;
    registrationSuccess?: string;
    passwordResetSuccess?: string;
  } | null;
  const fromPath = locationState?.from;
  const statusBanner = locationState?.passwordResetSuccess || locationState?.registrationSuccess;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [challenge, setChallenge] = useState<LoginChallengeData | null>(null);
  const [otp, setOtp] = useState('');
  const [expiresRemaining, setExpiresRemaining] = useState(0);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!challenge) return;
    const timer = window.setInterval(() => {
      setExpiresRemaining((prev) => (prev > 0 ? prev - 1 : 0));
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [challenge]);

  const handleCredentialsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError('Please enter both your email address and password.');
      return;
    }
    setSubmitting(true);
    setError(null);
    setInfoMessage(null);
    try {
      const challengeData = await login(email.trim(), password);
      setChallenge(challengeData);
      setOtp('');
      setExpiresRemaining(challengeData.expiresInSeconds);
      setResendCooldown(challengeData.resendCooldownSeconds);
      setInfoMessage(`We sent a 6-digit verification code to ${challengeData.maskedEmail}.`);
    } catch (err) {
      setError(extractApiError(err, 'Unable to sign in. Please verify your credentials.').message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!challenge) return;
    if (!isValidOtpCode(otp)) {
      setError('Please enter the 6-digit numeric verification code.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const user = await verifyLoginOtp({
        email: email.trim(),
        challengeToken: challenge.challengeToken,
        otp: otp.trim(),
      });
      const rolePrefix = `/${user.role.toLowerCase()}/`;
      const canUseFrom = Boolean(fromPath && fromPath.startsWith(rolePrefix));
      const target = canUseFrom ? fromPath! : getDashboardPathForRole(user.role);
      navigate(target, { replace: true });
    } catch (err) {
      setError(extractApiError(err, 'Verification failed. Check your code and try again.').message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    if (!challenge || resendCooldown > 0 || resending) return;
    setResending(true);
    setError(null);
    setInfoMessage(null);
    try {
      const nextChallenge = await resendLoginOtp({
        email: email.trim(),
        challengeToken: challenge.challengeToken,
      });
      setChallenge(nextChallenge);
      setOtp('');
      setExpiresRemaining(nextChallenge.expiresInSeconds);
      setResendCooldown(nextChallenge.resendCooldownSeconds);
      setInfoMessage(`A fresh 6-digit code was sent to ${nextChallenge.maskedEmail}.`);
    } catch (err) {
      setError(extractApiError(err, 'Unable to resend verification code right now.').message);
    } finally {
      setResending(false);
    }
  };

  const handleBackToCredentials = () => {
    setChallenge(null);
    setOtp('');
    setPassword('');
    setExpiresRemaining(0);
    setResendCooldown(0);
    setInfoMessage(null);
    setError(null);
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
              Municipal Public Works Portal
            </p>
            <h2 className="mt-4 font-display text-3xl font-bold leading-tight tracking-tight text-white text-balance">
              One trusted place to report, assign, and resolve neighborhood issues.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-white/80 text-pretty">
              Residents submit photos. Municipal staff triage and update. Admins audit every
              action. Every report keeps a permanent, transparent record.
            </p>

            {/* Sample preview cards */}
            <div className="mt-8 space-y-3">
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-md">
                <div className="min-w-0">
                  <p className="font-mono text-xs font-semibold text-white">CT-2026-0001</p>
                  <p className="mt-0.5 truncate text-sm font-medium text-white/90">
                    Road repair dispatched
                  </p>
                </div>
                <StatusBadge status="IN_PROGRESS" />
              </div>
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-md">
                <div className="min-w-0">
                  <p className="font-mono text-xs font-semibold text-white">CT-2026-0002</p>
                  <p className="mt-0.5 truncate text-sm font-medium text-white/90">
                    Streetlight restored
                  </p>
                </div>
                <StatusBadge status="RESOLVED" />
              </div>
            </div>
          </div>

          <p className="relative text-xs text-white/70">
            © CivicTrack · Community Issue Reporting &amp; Resolution
          </p>
        </aside>

        {/* ── Right form panel ───────────────────────────── */}
        <main className="flex flex-col justify-center px-4 py-10 sm:px-6 lg:px-10">
          <div className="mx-auto w-full max-w-md">
            {/* Top row: back + brand (mobile shows brand, desktop shows back) */}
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
                className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-brand-200/40 blur-3xl"
              />

              <div className="relative">
                <h1 className="font-display text-2xl font-bold tracking-tight text-ink-900">
                  {challenge ? 'Verify your sign-in' : 'Sign in to CivicTrack'}
                </h1>
                <p className="mt-1.5 text-sm text-ink-500 text-pretty">
                  {challenge
                    ? 'Enter the 6-digit verification code sent to your email address to complete sign-in.'
                    : 'Access your resident reports, staff triage queue, or admin console.'}
                </p>

                {/* Banners */}
                {statusBanner && !challenge && !error && (
                  <div
                    role="status"
                    className="mt-5 flex items-start gap-2.5 rounded-xl border border-accent-200/80 bg-accent-50 p-3 text-sm text-accent-800 animate-fade-up"
                  >
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-accent-600"
                      aria-hidden="true"
                    />
                    <span>{statusBanner}</span>
                  </div>
                )}

                {infoMessage && challenge && !error && (
                  <div
                    role="status"
                    className="mt-5 flex items-start gap-2.5 rounded-xl border border-brand-200/80 bg-brand-50 p-3 text-sm text-brand-900 animate-fade-up"
                  >
                    <MailCheck
                      className="mt-0.5 h-4 w-4 shrink-0 text-brand-700"
                      aria-hidden="true"
                    />
                    <span>{infoMessage}</span>
                  </div>
                )}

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

                {!challenge ? (
                  /* ── Credentials form ── */
                  <form onSubmit={handleCredentialsSubmit} className="mt-6 space-y-4">
                    <div className="animate-fade-up">
                      <label
                        htmlFor="login-email"
                        className="block text-sm font-medium text-ink-700"
                      >
                        Email address
                      </label>
                      <input
                        id="login-email"
                        type="email"
                        autoComplete="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="input mt-1.5"
                      />
                    </div>

                    <div className="animate-fade-up stagger-1">
                      <div className="flex items-center justify-between gap-2">
                        <label
                          htmlFor="login-password"
                          className="block text-sm font-medium text-ink-700"
                        >
                          Password
                        </label>
                        <Link
                          to="/forgot-password"
                          className="text-xs font-semibold text-brand-700 transition-colors hover:text-brand-800"
                        >
                          Forgot password?
                        </Link>
                      </div>
                      <input
                        id="login-password"
                        type="password"
                        autoComplete="current-password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter your password"
                        className="input mt-1.5"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="btn btn-primary min-h-[48px] w-full animate-fade-up stagger-2 text-sm"
                    >
                      {submitting ? 'Sending verification code...' : 'Sign In'}
                    </button>
                  </form>
                ) : (
                  /* ── OTP form ── */
                  <form onSubmit={handleOtpSubmit} className="mt-6 space-y-4">
                    <div className="animate-fade-up">
                      <div className="flex items-center justify-between gap-2">
                        <label
                          htmlFor="login-otp"
                          className="block text-sm font-medium text-ink-700"
                        >
                          6-digit verification code
                        </label>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums ${
                            expiresRemaining > 0
                              ? 'bg-ink-100 text-ink-600'
                              : 'bg-danger-50 text-danger-700'
                          }`}
                        >
                          <Clock3 className="h-3 w-3" aria-hidden="true" />
                          {expiresRemaining > 0
                            ? `Expires in ${formatCountdownSeconds(expiresRemaining)}`
                            : 'Code expired'}
                        </span>
                      </div>
                      <input
                        id="login-otp"
                        type="text"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        maxLength={6}
                        required
                        value={otp}
                        onChange={(e) => setOtp(sanitizeOtpInput(e.target.value))}
                        placeholder="000000"
                        className="input mt-1.5 text-center font-mono text-xl tracking-[0.5em] placeholder:text-ink-300"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={submitting || !isValidOtpCode(otp)}
                      className="btn btn-primary min-h-[48px] w-full animate-fade-up stagger-1 text-sm"
                    >
                      {submitting ? 'Verifying...' : 'Verify OTP'}
                    </button>

                    <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:items-center sm:justify-between animate-fade-up stagger-2">
                      <button
                        type="button"
                        disabled={resendCooldown > 0 || resending}
                        onClick={() => void handleResendOtp()}
                        className="btn btn-outline min-h-[44px] px-3.5 py-2 text-xs"
                      >
                        {resending
                          ? 'Sending...'
                          : resendCooldown > 0
                          ? `Resend OTP (${resendCooldown}s)`
                          : 'Resend OTP'}
                      </button>
                      <button
                        type="button"
                        onClick={handleBackToCredentials}
                        className="min-h-[44px] rounded-lg px-3 py-2 text-xs font-semibold text-ink-600 transition-colors hover:bg-ink-100 hover:text-ink-900"
                      >
                        Use a different account
                      </button>
                    </div>
                  </form>
                )}

                <div className="relative mt-6 flex items-center gap-3">
                  <span aria-hidden="true" className="h-px flex-1 bg-border" />
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">
                    or
                  </span>
                  <span aria-hidden="true" className="h-px flex-1 bg-border" />
                </div>

                <p className="mt-5 text-center text-sm text-ink-500">
                  New resident?{' '}
                  <Link
                    to="/register"
                    className="font-semibold text-brand-700 transition-colors hover:text-brand-800"
                  >
                    Create a resident account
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