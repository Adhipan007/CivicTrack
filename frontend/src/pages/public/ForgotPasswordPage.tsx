import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft, MailCheck } from 'lucide-react';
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

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-md">
        <div className="flex items-center justify-between">
          <Link to="/login" className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900">
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to sign in</span>
          </Link>
          <Link to="/">
            <BrandMark />
          </Link>
        </div>

        <div className="mt-6 rounded-lg border border-slate-200 bg-white p-6 sm:p-8">
          <h1 className="font-display text-2xl font-bold text-slate-900">Reset your password</h1>
          <p className="mt-1.5 text-sm text-slate-600">
            {step === 'email' && 'Enter your account email address to receive a 6-digit password reset code.'}
            {step === 'otp' && 'Check your email and enter the 6-digit verification code below.'}
            {step === 'reset' && 'Set a new password with at least 8 characters.'}
          </p>

          {infoMessage && !error && (
            <div
              role="status"
              className="mt-5 flex items-start gap-2.5 rounded-md border border-blue-200 bg-blue-50 p-3 text-sm text-blue-900"
            >
              <MailCheck className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" aria-hidden="true" />
              <span>{infoMessage}</span>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2.5 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {step === 'email' && (
            <form onSubmit={handleRequestOtp} className="mt-6 space-y-4">
              <div>
                <label htmlFor="reset-email" className="block text-sm font-medium text-slate-700">
                  Email address
                </label>
                <input
                  id="reset-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="mt-1.5 min-h-[44px] w-full rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="min-h-[44px] w-full rounded-md bg-blue-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-800 transition-colors disabled:opacity-60"
              >
                {submitting ? 'Sending code...' : 'Send Verification Code'}
              </button>
            </form>
          )}

          {step === 'otp' && (
            <form onSubmit={handleVerifyOtp} className="mt-6 space-y-4">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="reset-otp" className="block text-sm font-medium text-slate-700">
                    6-digit verification code
                  </label>
                  <span className="text-xs tabular-nums text-slate-500">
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
                  className="mt-1.5 min-h-[44px] w-full rounded-md border border-slate-300 bg-white px-3.5 py-2 text-center font-mono text-lg tracking-[0.35em] text-slate-900 placeholder:text-slate-300 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>

              <button
                type="submit"
                disabled={submitting || !isValidOtpCode(otp)}
                className="min-h-[44px] w-full rounded-md bg-blue-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-800 transition-colors disabled:opacity-60"
              >
                {submitting ? 'Verifying...' : 'Verify Code'}
              </button>

              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between pt-1">
                <button
                  type="button"
                  disabled={resendCooldown > 0 || resending}
                  onClick={() => void handleResendOtp()}
                  className="min-h-[44px] rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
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
                  className="min-h-[44px] rounded-md px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900"
                >
                  Change email
                </button>
              </div>
            </form>
          )}

          {step === 'reset' && (
            <form onSubmit={handleResetPassword} className="mt-6 space-y-4">
              <div>
                <label htmlFor="reset-new-password" className="block text-sm font-medium text-slate-700">
                  New password
                </label>
                <input
                  id="reset-new-password"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="mt-1.5 min-h-[44px] w-full rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>

              <div>
                <label htmlFor="reset-confirm-password" className="block text-sm font-medium text-slate-700">
                  Confirm new password
                </label>
                <input
                  id="reset-confirm-password"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your new password"
                  className="mt-1.5 min-h-[44px] w-full rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="min-h-[44px] w-full rounded-md bg-blue-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-800 transition-colors disabled:opacity-60"
              >
                {submitting ? 'Updating password...' : 'Update Password'}
              </button>
            </form>
          )}

          <p className="mt-6 text-center text-sm text-slate-600">
            Remembered your password?{' '}
            <Link to="/login" className="font-medium text-blue-700 hover:text-blue-800">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
