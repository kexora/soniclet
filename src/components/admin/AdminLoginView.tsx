import { useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  GitBranch,
  KeyRound,
  Lock,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import type { AdminStatusResponse } from '../../utils/adminApi';

interface AdminLoginViewProps {
  authLoading: boolean;
  signingIn: boolean;
  status: AdminStatusResponse | null;
  authConfigured: boolean | null;
  missingVars: string[];
  errorMessage: string | null;
  onLogin: (adminId: string, password: string) => Promise<void>;
  onBackToRadio: () => void;
}

export function AdminLoginView({
  authLoading,
  signingIn,
  status,
  authConfigured,
  missingVars,
  errorMessage,
  onLogin,
  onBackToRadio,
}: AdminLoginViewProps) {
  const [adminId, setAdminId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const authNotConfigured = authConfigured === false || (status !== null && !status.authConfigured);
  const resolvedMissing = missingVars.length > 0 ? missingVars : (status?.missing ?? []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!adminId.trim() || !password || signingIn) return;
    await onLogin(adminId.trim(), password);
  };

  return (
    <div
      className="h-[100dvh] w-full bg-[#0c0a09] text-[#fffbf5] flex flex-col justify-between relative overflow-y-auto overscroll-y-contain touch-pan-y"
      data-testid="admin-login-page"
    >
      <div
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            'radial-gradient(ellipse 68% 48% at 50% 18%, rgba(245, 158, 11, 0.11) 0%, rgba(12, 10, 9, 0) 70%)',
        }}
        aria-hidden="true"
      />

      {/* Top minimal navigation */}
      <header className="relative z-10 w-full max-w-5xl mx-auto px-3.5 sm:px-5 py-3.5 sm:py-4 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBackToRadio}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-white/10 bg-white/[0.03] text-xs font-medium text-stone-300 hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          data-testid="admin-back-to-radio"
        >
          <ArrowLeft className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Back to Radio</span>
        </button>
        <div className="inline-flex items-center gap-2">
          <img
            src="/src/assets/soniclet.png"
            alt="Soniclet"
            className="w-5 h-5 rounded-md object-cover border border-white/15"
          />
          <span className="text-[11px] font-mono-tabular tracking-[0.12em] uppercase text-stone-400">
            SONICLET ADMIN
          </span>
        </div>
      </header>

      {/* Center login card */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-3.5 py-4">
        <div className="w-full max-w-[400px] rounded-2xl border border-white/12 bg-[#14110f]/94 backdrop-blur-xl p-5 sm:p-6 space-y-5 shadow-[0_24px_64px_rgba(0,0,0,0.65)]">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-400 flex items-center justify-center shrink-0">
              {authNotConfigured ? (
                <ShieldAlert className="w-5 h-5" aria-hidden="true" />
              ) : (
                <ShieldCheck className="w-5 h-5" aria-hidden="true" />
              )}
            </div>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-xl font-display font-bold tracking-tight text-white">
                Soniclet Admin Console
              </h1>
              <p className="mt-1 text-xs text-stone-400 leading-relaxed">
                Sign in with your Admin ID &amp; Password to update radio categories and compact JSON song files in GitHub.
              </p>
            </div>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200 leading-relaxed"
            >
              {errorMessage}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <label className="block space-y-1.5 text-xs">
              <span className="text-stone-300 font-medium">Admin ID</span>
              <input
                type="text"
                name="adminId"
                required
                autoComplete="username"
                value={adminId}
                onChange={(e) => setAdminId(e.target.value)}
                placeholder="Enter Admin ID"
                data-testid="admin-id-input"
                className="w-full h-10 px-3.5 rounded-xl bg-white/[0.04] border border-white/12 text-sm text-white placeholder:text-stone-500 focus:outline-none focus:border-amber-500"
              />
            </label>

            <label className="block space-y-1.5 text-xs">
              <span className="text-stone-300 font-medium">Password</span>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter Password"
                  data-testid="admin-password-input"
                  className="w-full h-10 pl-3.5 pr-10 rounded-xl bg-white/[0.04] border border-white/12 text-sm text-white placeholder:text-stone-500 focus:outline-none focus:border-amber-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-stone-400 hover:text-white cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Eye className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </label>

            <button
              type="submit"
              disabled={signingIn || authLoading || !adminId.trim() || !password}
              data-testid="admin-login-submit"
              className="w-full h-10 inline-flex items-center justify-center gap-2 px-4 rounded-xl bg-amber-500 text-stone-950 text-xs sm:text-sm font-semibold hover:bg-amber-400 active:scale-[0.99] transition-all cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed"
            >
              <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>
                {signingIn ? 'Verifying...' : authLoading ? 'Checking session...' : 'Sign In'}
              </span>
            </button>

            {(authNotConfigured || resolvedMissing.length > 0) && (
              <div
                data-testid="admin-missing-env-banner"
                className="rounded-xl border border-amber-500/25 bg-amber-500/[0.06] p-3 text-[11px] space-y-2 text-stone-300 leading-relaxed"
              >
                <div className="font-semibold text-amber-300 flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    {authNotConfigured
                      ? 'Missing Worker Environment Variables'
                      : 'Optional Sync / Session Secrets Unset'}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {resolvedMissing.map((name) => (
                    <code
                      key={name}
                      className="px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 font-mono-tabular text-[10px] text-amber-200"
                    >
                      {name}
                    </code>
                  ))}
                </div>
                <p className="text-stone-400">
                  Add these in Cloudflare Workers &rarr; Settings &rarr; Variables and Secrets (or{' '}
                  <code className="font-mono-tabular text-stone-300">npx wrangler secret put</code>).
                </p>
              </div>
            )}

            <div className="pt-2.5 border-t border-white/10 flex items-start gap-2 text-[11px] text-stone-400 leading-relaxed">
              <GitBranch className="w-3.5 h-3.5 text-stone-500 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                {status?.githubConfigured && status.repo
                  ? `Connected to ${status.repo} (${status.branch}) via Cloudflare Pages Functions.`
                  : 'Protected by server-side HMAC session cookies and Web Crypto verification.'}
              </span>
            </div>
          </form>
        </div>
      </main>

      <footer className="relative z-10 py-3 text-center text-[10px] font-mono-tabular tracking-[0.14em] uppercase text-stone-500">
        SONICLET · BY KEXORA
      </footer>
    </div>
  );
}
