import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft, CheckCircle2, MailCheck } from 'lucide-react';
import { BrandMark } from '../../components/BrandMark';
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
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-md">
        <div className="flex items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900">
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to home</span>
          </Link>
          <Link to="/">
            <BrandMark />
          </Link>
        </div>

        <div className="mt-6 rounded-lg border border-slate-200 bg-white p-6 sm:p-8">
          <h1 className="font-display text-2xl font-bold text-slate-900">
            {challenge ? 'Verify your sign-in' : 'Sign in to CivicTrack'}
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            {challenge
              ? 'Enter the 6-digit verification code sent to your email address to complete sign-in.'
              : 'Access your resident reports, staff triage queue, or admin console.'}
          </p>

          {statusBanner && !challenge && !error && (
            <div
              role="status"
              className="mt-5 flex items-start gap-2.5 rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
              <span>{statusBanner}</span>
            </div>
          )}

          {infoMessage && challenge && !error && (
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

          {!challenge ? (
            <form onSubmit={handleCredentialsSubmit} className="mt-6 space-y-4">
              <div>
                <label htmlFor="login-email" className="block text-sm font-medium text-slate-700">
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
                  className="mt-1.5 min-h-[44px] w-full rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>

              <div>
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="login-password" className="block text-sm font-medium text-slate-700">
                    Password
                  </label>
                  <Link
                    to="/forgot-password"
                    className="text-xs font-medium text-blue-700 hover:text-blue-800"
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
                  className="mt-1.5 min-h-[44px] w-full rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="min-h-[44px] w-full rounded-md bg-blue-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-800 transition-colors disabled:opacity-60"
              >
                {submitting ? 'Sending verification code...' : 'Sign In'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleOtpSubmit} className="mt-6 space-y-4">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="login-otp" className="block text-sm font-medium text-slate-700">
                    6-digit verification code
                  </label>
                  <span className="text-xs tabular-nums text-slate-500">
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
                  className="mt-1.5 min-h-[44px] w-full rounded-md border border-slate-300 bg-white px-3.5 py-2 text-center font-mono text-lg tracking-[0.35em] text-slate-900 placeholder:text-slate-300 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>

              <button
                type="submit"
                disabled={submitting || !isValidOtpCode(otp)}
                className="min-h-[44px] w-full rounded-md bg-blue-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-800 transition-colors disabled:opacity-60"
              >
                {submitting ? 'Verifying...' : 'Verify OTP'}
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
                  onClick={handleBackToCredentials}
                  className="min-h-[44px] rounded-md px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900"
                >
                  Use a different account
                </button>
              </div>
            </form>
          )}

          <p className="mt-6 text-center text-sm text-slate-600">
            New resident?{' '}
            <Link to="/register" className="font-medium text-blue-700 hover:text-blue-800">
              Create a resident account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
