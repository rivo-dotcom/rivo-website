import { User } from 'firebase/auth';
import {
  ArrowLeft,
  Database,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import React, { useState } from 'react';
import { RIVO_LOGO_IMAGE } from '../../data/defaultCatalog';
import {
  isSuperAdminEmail,
  sendAdminEmailVerification,
  sendAdminResetPassword,
  signInAdminWithEmail,
  signInWithGoogle,
  signOutUser,
  SUPER_ADMIN_EMAIL,
} from '../../lib/firebase';
import { FirebaseStatusBanner } from '../FirebaseStatusBanner';

interface AdminLoginGateProps {
  user: User | null;
  authReady: boolean;
  checkingAccess: boolean;
  isAuthorizedAdmin: boolean;
  onRefreshAccess: () => Promise<void>;
  onEnterLocalBackupAdmin: () => void;
  onGoToStorefront: () => void;
}

function mapFirebaseAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';
  switch (code) {
    case 'auth/unauthorized-domain':
      return `Preview domain "${window.location.hostname}" is not yet listed in Firebase Console → Authentication → Settings → Authorized Domains. Copy the domain from the top banner, or use Local Fallback Admin below for instant testing.`;
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email or password. Please check your credentials and try again.';
    case 'auth/operation-not-allowed':
      return 'Email & Password sign-in is not enabled in Firebase Console. Use Google Sign-In above or Local Fallback Admin below.';
    case 'auth/too-many-requests':
      return 'Too many failed sign-in attempts. Please wait a few minutes or reset your password.';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in popup was closed before finishing.';
    case 'auth/invalid-email':
      return 'Please enter a valid administrator email address.';
    default:
      return err instanceof Error ? err.message : 'Authentication failed. Please try again.';
  }
}

export function AdminLoginGate({
  user,
  authReady,
  checkingAccess,
  isAuthorizedAdmin,
  onRefreshAccess,
  onEnterLocalBackupAdmin,
  onGoToStorefront,
}: AdminLoginGateProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const [verifySent, setVerifySent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (!email.trim() || password.length < 6) {
      setError('Enter your administrator email and password (minimum 6 characters).');
      return;
    }

    setSubmitting(true);
    try {
      await signInAdminWithEmail(email, password);
      setPassword('');
    } catch (err) {
      setError(mapFirebaseAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError(null);
    setNotice(null);
    setGoogleLoading(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setError(mapFirebaseAuthError(err));
    } finally {
      setGoogleLoading(false);
    }
  };

  const handlePasswordReset = async () => {
    setError(null);
    setNotice(null);
    if (!email.trim()) {
      setError('Enter your admin email address first, then click Reset Password.');
      return;
    }
    setResetLoading(true);
    try {
      await sendAdminResetPassword(email);
      setNotice(`Password reset link sent to ${email.trim()}. Check your inbox.`);
    } catch (err) {
      setError(mapFirebaseAuthError(err));
    } finally {
      setResetLoading(false);
    }
  };

  const handleSendVerification = async () => {
    if (!user) return;
    setError(null);
    try {
      await sendAdminEmailVerification(user);
      setVerifySent(true);
      setNotice(`Verification link sent to ${user.email}. Click the link, then tap Refresh.`);
    } catch (err) {
      setError(mapFirebaseAuthError(err));
    }
  };

  const handleReloadVerification = async () => {
    if (!user) return;
    setError(null);
    await user.reload();
    await onRefreshAccess();
  };

  if (!authReady || checkingAccess) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col">
        <FirebaseStatusBanner />
        <div className="flex-1 flex items-center justify-center p-6">
          <div className="flex flex-col items-center gap-3 text-center">
            <div className="w-12 h-12 rounded-xl overflow-hidden border border-slate-200 bg-white">
              <img
                src={RIVO_LOGO_IMAGE}
                alt="Rivo Admin"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <p className="text-sm font-medium text-slate-600">Verifying administrator session...</p>
          </div>
        </div>
      </div>
    );
  }

  // Case 1: Secondary admin signed in via Email/Password, email not yet verified
  // Note: Permanent Super Admin ("aaravojha93@gmail.com") is NEVER gated here.
  if (user && !user.emailVerified && !isSuperAdminEmail(user.email)) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col">
        <FirebaseStatusBanner />
        <div className="flex-1 flex items-center justify-center p-5">
          <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 p-8 shadow-xs">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-700 shrink-0">
                <Mail className="w-5 h-5" />
              </div>
              <div>
                <h1 className="font-display text-lg font-bold text-slate-950">
                  Verify Admin Email
                </h1>
                <p className="text-xs text-slate-500">{user.email}</p>
              </div>
            </div>

            <p className="mt-4 text-sm text-slate-600 leading-relaxed">
              Database security rules require a verified email address for secondary administrators
              before granting access to RIVO orders and store controls.
            </p>

            {notice && (
              <div className="mt-4 p-3 rounded-lg bg-sky-50 border border-sky-200 text-xs text-sky-900">
                {notice}
              </div>
            )}
            {error && (
              <div className="mt-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                {error}
              </div>
            )}

            <div className="mt-6 space-y-2.5">
              <button
                type="button"
                onClick={handleSendVerification}
                disabled={verifySent}
                className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-sky-600 hover:bg-sky-700 disabled:opacity-60 rounded-lg transition-colors"
              >
                {verifySent ? 'Verification Email Sent' : 'Send Verification Email'}
              </button>
              <button
                type="button"
                onClick={handleReloadVerification}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold text-slate-800 bg-white border border-slate-200 hover:border-slate-300 rounded-lg transition-colors"
              >
                <RefreshCw className="w-4 h-4" />
                <span>I&apos;ve Verified — Refresh Access</span>
              </button>
              <button
                type="button"
                onClick={() => void signOutUser()}
                className="w-full inline-flex items-center justify-center gap-2 py-2 text-xs font-medium text-slate-500 hover:text-slate-900"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Case 2: Signed in, but NOT an authorized administrator
  if (user && !isAuthorizedAdmin) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col">
        <FirebaseStatusBanner />
        <div className="flex-1 flex items-center justify-center p-5">
          <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 p-8 shadow-xs">
            <div className="w-11 h-11 rounded-xl bg-red-50 border border-red-200 flex items-center justify-center text-red-700">
              <Lock className="w-5 h-5" />
            </div>
            <h1 className="mt-4 font-display text-xl font-bold text-slate-950">
              Administrator Access Denied
            </h1>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Signed in as <span className="font-semibold text-slate-900">{user.email}</span>. This
              account does not have administrator permissions for the RIVO Console. Sign in with the
              Super Admin Google account (<span className="font-mono text-xs">{SUPER_ADMIN_EMAIL}</span>)
              for instant access.
            </p>

            <div className="mt-6 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => void signOutUser()}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold text-white bg-slate-950 hover:bg-slate-800 rounded-lg transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out &amp; Switch Account</span>
              </button>
              <button
                type="button"
                onClick={onGoToStorefront}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:border-slate-300 rounded-lg transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Return to RIVO Storefront</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Case 3: Unauthenticated — Dedicated Admin Login Page
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <FirebaseStatusBanner />

      <div className="flex-1 flex flex-col justify-between p-5 sm:p-8">
        <div className="max-w-md w-full mx-auto">
          <button
            type="button"
            onClick={onGoToStorefront}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to RIVO Storefront</span>
          </button>
        </div>

        <div className="w-full max-w-md mx-auto my-6 bg-white rounded-2xl border border-slate-200/90 p-7 sm:p-9 shadow-xs">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-xl overflow-hidden border border-slate-200 bg-[#fafaf8] shrink-0">
              <img
                src={RIVO_LOGO_IMAGE}
                alt="Rivo logo"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-sky-700">
                Restricted Console
              </p>
              <h1 className="font-display text-2xl font-bold tracking-tight text-slate-950">
                RIVO Admin Sign In
              </h1>
            </div>
          </div>

          <p className="mt-3 text-sm text-slate-600 leading-relaxed">
            Sign in with your Super Admin Google account for instant full dashboard access, or use
            backup Email &amp; Password credentials below.
          </p>

          {notice && (
            <div
              role="status"
              className="mt-5 p-3.5 rounded-lg bg-sky-50 border border-sky-200 text-xs text-sky-900 leading-relaxed"
            >
              {notice}
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mt-5 p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800 leading-relaxed"
            >
              {error}
            </div>
          )}

          {/* Primary Instant Google Super Admin Login */}
          <button
            type="button"
            disabled={googleLoading}
            onClick={handleGoogleLogin}
            className="mt-6 w-full py-3 px-4 text-sm font-bold text-white bg-sky-600 hover:bg-sky-700 disabled:opacity-60 rounded-lg transition-colors min-h-[44px]"
          >
            {googleLoading ? 'Opening Google Sign-In...' : 'Sign In with Google (Super Admin)'}
          </button>

          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-slate-200" />
            <span className="text-xs font-medium text-slate-400">or backup email login</span>
            <div className="h-px flex-1 bg-slate-200" />
          </div>

          <form onSubmit={handleEmailLogin} className="space-y-4">
            <div>
              <label
                htmlFor="admin-email"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-500"
              >
                Admin Email
              </label>
              <div className="relative mt-1.5">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="admin-email"
                  type="email"
                  autoComplete="username"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="aaravojha93@gmail.com"
                  className="w-full pl-10 pr-3.5 py-2.5 text-sm text-slate-950 bg-white border border-slate-200 rounded-lg focus:border-sky-600 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="admin-password"
                  className="block text-xs font-semibold uppercase tracking-wider text-slate-500"
                >
                  Password
                </label>
                <button
                  type="button"
                  disabled={resetLoading}
                  onClick={handlePasswordReset}
                  className="text-xs font-medium text-sky-700 hover:text-sky-800 disabled:opacity-60"
                >
                  {resetLoading ? 'Sending...' : 'Forgot password?'}
                </button>
              </div>
              <div className="relative mt-1.5">
                <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full pl-10 pr-10 py-2.5 text-sm text-slate-950 bg-white border border-slate-200 rounded-lg focus:border-sky-600 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-slate-950 hover:bg-slate-800 disabled:opacity-60 rounded-lg transition-colors min-h-[44px]"
            >
              {submitting ? 'Signing in...' : 'Sign In with Email & Password'}
            </button>
          </form>

          {/* Local Fallback Admin Option for Testing when Preview Domain is Not Yet Authorized */}
          <div className="mt-5 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={onEnterLocalBackupAdmin}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-3 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
            >
              <Database className="w-3.5 h-3.5 text-sky-700" />
              <span>Backup Local Preview Admin (localStorage Fallback)</span>
            </button>
            <p className="mt-2 text-[11px] text-slate-400 text-center">
              Use if your preview domain is not yet added to Firebase Authorized Domains.
            </p>
          </div>

          <div className="mt-5 pt-4 border-t border-slate-100 flex items-center gap-2 text-xs text-slate-500">
            <ShieldCheck className="w-4 h-4 text-sky-700 shrink-0" />
            <span>Protected by Firebase Authentication &amp; server-side Firestore security rules.</span>
          </div>
        </div>

        <div className="text-center text-xs text-slate-400">
          RIVO Administration · Authorized personnel only
        </div>
      </div>
    </div>
  );
}
