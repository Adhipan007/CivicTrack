import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  MailCheck,
  ShieldCheck,
  KeyRound,
  Mail,
  Lock,
  Clock3,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { BrandMark } from '../../components/BrandMark';
import { extractApiError } from '../../services/api';
import { authService } from '../../services/civicService';
import {
  PASSWORD_RESET_SUCCESS_MESSAGE,
  formatCountdownSeconds,
  isValidOtpCode,
  sanitizeOtpInput,
} from '../../shared/civicDomain';

type ResetStep = 'email' | 'otp' | 'reset';

const STEP_META: Array<{ key: ResetStep; label: string }> = [
  { key: 'email', label: 'Email' },
  { key: 'otp', label: 'Verify' },
  { key: 'reset', label: 'Reset' },
];

export function ForgotPasswordPage() {
  const navigate = useNavigate();

  const [step, setStep] = useState<ResetStep>('email');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [expiresRemaining, setExpiresRemaining] = useState(0);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (step !== 'otp') return;
    const timer = window.setInterval(() => {
      setExpiresRemaining((prev) => (prev > 0 ? prev - 1 : 0));
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [step]);

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    setSubmitting(true);
    setError(null);
    setInfoMessage(null);
    try {
      const res = await authService.requestPasswordResetOtp(cleanEmail);
      setOtp('');
      setExpiresRemaining(res.expiresInSeconds);
      setResendCooldown(res.resendCooldownSeconds);
      setInfoMessage(res.message);
      setStep('otp');
    } catch (err) {
      setError(extractApiError(err, 'Unable to send a reset verification code.').message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    if (resendCooldown > 0 || resending) return;
    setResending(true);
    setError(null);
    setInfoMessage(null);
    try {
      const res = await authService.requestPasswordResetOtp(email.trim());
      setOtp('');
      setExpiresRemaining(res.expiresInSeconds);
      setResendCooldown(res.resendCooldownSeconds);
      setInfoMessage(res.message);
    } catch (err) {
      setError(extractApiError(err, 'Unable to resend verification code right now.').message);
    } finally {
      setResending(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidOtpCode(otp)) {
      setError('Please enter the 6-digit numeric verification code.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await authService.verifyPasswordResetOtp({
        email: email.trim(),
        otp: otp.trim(),
      });
      setResetToken(res.resetToken);
      setInfoMessage('Code verified. Choose a new password for your account.');
      setStep('reset');
    } catch (err) {
      setError(extractApiError(err, 'Invalid or expired verification code.').message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await authService.resetPassword({
        email: email.trim(),
        resetToken,
        newPassword,
        confirmPassword,
      });
      navigate('/login', {
        replace: true,
        state: { passwordResetSuccess: PASSWORD_RESET_SUCCESS_MESSAGE },
      });
    } catch (err) {
      setError(extractApiError(err, 'Unable to reset your password.').message);
    } finally {
      setSubmitting(false);
    }
  };

  const activeStepIndex = STEP_META.findIndex((s) => s.key === step);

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
              Secure account recovery
            </p>
            <h2 className="mt-4 font-display text-3xl font-bold leading-tight tracking-tight text-white text-balance">
              Get back into your account with a verified email code.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-white/80 text-pretty">
              We'll send a one-time 6-digit code to your registered email. Verify it, then choose
              a fresh password. Your reports and history remain untouched.
            </p>

            <div className="mt-8 flex items-center gap-2">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="h-1.5 flex-1 rounded-full bg-white/25 overflow-hidden"
                >
                  <div
                    className="h-full rounded-full bg-white transition-all duration-500"
                    style={{ width: i <= activeStepIndex ? '100%' : '0%' }}
                  />
                </div>
              ))}
            </div>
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
                to="/login"
                className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium text-ink-500 transition-colors hover:bg-ink-100 hover:text-ink-900"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Back to sign in</span>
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
                {/* Header icon */}
                <div className="flex items-center gap-3">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-accent-600 text-white shadow-glow">
                    {step === 'email' && <Mail className="h-5 w-5" aria-hidden="true" />}
                    {step === 'otp' && <KeyRound className="h-5 w-5" aria-hidden="true" />}
                    {step === 'reset' && <Lock className="h-5 w-5" aria-hidden="true" />}
                  </span>
                  <div>
                    <h1 className="font-display text-2xl font-bold tracking-tight text-ink-900">
                      Reset your password
                    </h1>
                    <p className="mt-0.5 text-sm text-ink-500 text-pretty">
                      {step === 'email' &&
                        'Enter your account email address to receive a 6-digit password reset code.'}
                      {step === 'otp' &&
                        'Check your email and enter the 6-digit verification code below.'}
                      {step === 'reset' && 'Set a new password with at least 8 characters.'}
                    </p>
                  </div>
                </div>

                {/* Step progress (mobile + desktop inside card) */}
                <div className="mt-5 flex items-center gap-2">
                  {STEP_META.map((s, i) => {
                    const active = i === activeStepIndex;
                    const done = i < activeStepIndex;
                    return (
                      <div key={s.key} className="flex flex-1 items-center gap-2">
                        <span
                          className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold transition-colors ${
                            done
                              ? 'bg-accent-500 text-white'
                              : active
                              ? 'bg-brand-600 text-white shadow-glow'
                              : 'bg-ink-100 text-ink-400'
                          }`}
                        >
                          {done ? (
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            i + 1
                          )}
                        </span>
                        <span
                          className={`text-xs font-semibold transition-colors ${
                            active
                              ? 'text-ink-900'
                              : done
                              ? 'text-accent-700'
                              : 'text-ink-400'
                          }`}
                        >
                          {s.label}
                        </span>
                        {i < STEP_META.length - 1 && (
                          <span
                            aria-hidden="true"
                            className={`h-px flex-1 ${
                              done ? 'bg-accent-300' : 'bg-border'
                            }`}
                          />
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Banners */}
                {infoMessage && !error && (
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

                {/* Step forms */}
                <AnimatePresence mode="wait">
                  {step === 'email' && (
                    <motion.form
                      key="step-email"
                      onSubmit={handleRequestOtp}
                      initial={{ opacity: 0, x: 12 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -12 }}
                      transition={{ duration: 0.25 }}
                      className="mt-6 space-y-4"
                    >
                      <div>
                        <label
                          htmlFor="reset-email"
                          className="block text-sm font-medium text-ink-700"
                        >
                          Email address
                        </label>
                        <div className="relative">
                          <Mail
                            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400"
                            aria-hidden="true"
                          />
                          <input
                            id="reset-email"
                            type="email"
                            autoComplete="email"
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="you@example.com"
                            className="input mt-1.5 pl-9"
                          />
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={submitting}
                        className="btn btn-primary min-h-[48px] w-full text-sm"
                      >
                        {submitting ? 'Sending code...' : 'Send Verification Code'}
                      </button>
                    </motion.form>
                  )}

                  {step === 'otp' && (
                    <motion.form
                      key="step-otp"
                      onSubmit={handleVerifyOtp}
                      initial={{ opacity: 0, x: 12 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -12 }}
                      transition={{ duration: 0.25 }}
                      className="mt-6 space-y-4"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <label
                            htmlFor="reset-otp"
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
                          id="reset-otp"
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
                        className="btn btn-primary min-h-[48px] w-full text-sm"
                      >
                        {submitting ? 'Verifying...' : 'Verify Code'}
                      </button>

                      <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:items-center sm:justify-between">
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
                          onClick={() => {
                            setStep('email');
                            setOtp('');
                            setError(null);
                            setInfoMessage(null);
                          }}
                          className="min-h-[44px] rounded-lg px-3 py-2 text-xs font-semibold text-ink-600 transition-colors hover:bg-ink-100 hover:text-ink-900"
                        >
                          Change email
                        </button>
                      </div>
                    </motion.form>
                  )}

                  {step === 'reset' && (
                    <motion.form
                      key="step-reset"
                      onSubmit={handleResetPassword}
                      initial={{ opacity: 0, x: 12 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -12 }}
                      transition={{ duration: 0.25 }}
                      className="mt-6 space-y-4"
                    >
                      <div>
                        <label
                          htmlFor="reset-new-password"
                          className="block text-sm font-medium text-ink-700"
                        >
                          New password
                        </label>
                        <div className="relative">
                          <Lock
                            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400"
                            aria-hidden="true"
                          />
                          <input
                            id="reset-new-password"
                            type="password"
                            autoComplete="new-password"
                            required
                            minLength={8}
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                            placeholder="Minimum 8 characters"
                            className="input mt-1.5 pl-9"
                          />
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="reset-confirm-password"
                          className="block text-sm font-medium text-ink-700"
                        >
                          Confirm new password
                        </label>
                        <div className="relative">
                          <Lock
                            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400"
                            aria-hidden="true"
                          />
                          <input
                            id="reset-confirm-password"
                            type="password"
                            autoComplete="new-password"
                            required
                            minLength={8}
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            placeholder="Re-enter your new password"
                            className="input mt-1.5 pl-9"
                          />
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={submitting}
                        className="btn btn-primary min-h-[48px] w-full text-sm"
                      >
                        {submitting ? 'Updating password...' : 'Update Password'}
                      </button>
                    </motion.form>
                  )}
                </AnimatePresence>

                <div className="relative mt-6 flex items-center gap-3">
                  <span aria-hidden="true" className="h-px flex-1 bg-border" />
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">
                    or
                  </span>
                  <span aria-hidden="true" className="h-px flex-1 bg-border" />
                </div>

                <p className="mt-5 text-center text-sm text-ink-500">
                  Remembered your password?{' '}
                  <Link
                    to="/login"
                    className="font-semibold text-brand-700 transition-colors hover:text-brand-800"
                  >
                    Sign in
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