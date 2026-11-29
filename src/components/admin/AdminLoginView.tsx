import { ArrowLeft, Lock, ShieldAlert, ShieldCheck, LogOut } from 'lucide-react';
import type { User } from 'firebase/auth';

interface AdminLoginViewProps {
  authLoading: boolean;
  signingIn: boolean;
  user: User | null;
  accessDenied: boolean;
  errorMessage: string | null;
  onGoogleSignIn: () => void;
  onSignOut: () => void;
  onBackToRadio: () => void;
}

export function AdminLoginView({
  authLoading,
  signingIn,
  user,
  accessDenied,
  errorMessage,
  onGoogleSignIn,
  onSignOut,
  onBackToRadio,
}: AdminLoginViewProps) {
  return (
    <div
      className="h-[100dvh] w-full bg-[#0c0a09] text-[#fffbf5] flex flex-col justify-between relative overflow-y-auto overscroll-y-contain touch-pan-y"
      data-testid="admin-login-page"
    >
      {/* Subtle atmospheric glow */}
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
            src="/src/assets/soniclet.jpg"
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
              {accessDenied ? (
                <ShieldAlert className="w-5 h-5" aria-hidden="true" />
              ) : (
                <ShieldCheck className="w-5 h-5" aria-hidden="true" />
              )}
            </div>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-xl font-display font-bold tracking-tight text-white">
                {accessDenied ? 'Admin Access Required' : 'Soniclet Admin Console'}
              </h1>
              <p className="mt-1 text-xs text-stone-400 leading-relaxed">
                {accessDenied
                  ? 'This Google account is not authorized in Soniclet RBAC rules.'
                  : 'Sign in with your verified administrator Google account to manage stations, songs & live telemetry.'}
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

          {authLoading ? (
            <div className="py-5 text-center text-xs text-stone-400">
              Verifying Firebase session...
            </div>
          ) : accessDenied && user ? (
            <div className="space-y-3.5">
              <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 text-xs space-y-0.5">
                <div className="text-[11px] text-stone-400">Signed in account</div>
                <div className="font-medium text-white break-all">{user.email}</div>
                <div className="font-mono-tabular text-[10px] text-stone-500 break-all">
                  UID: {user.uid}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onSignOut}
                  className="flex-1 h-9 inline-flex items-center justify-center gap-1.5 px-3.5 rounded-xl bg-amber-500 text-stone-950 text-xs font-semibold hover:bg-amber-400 transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Switch Account</span>
                </button>
                <button
                  type="button"
                  onClick={onBackToRadio}
                  className="h-9 px-3.5 rounded-xl border border-white/15 text-stone-200 text-xs font-medium hover:bg-white/5 transition-colors cursor-pointer"
                >
                  Open Radio
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3.5">
              <button
                type="button"
                onClick={onGoogleSignIn}
                disabled={signingIn}
                data-testid="admin-google-signin"
                className="w-full h-10 inline-flex items-center justify-center gap-2.5 px-4 rounded-xl bg-amber-500 text-stone-950 text-xs sm:text-sm font-semibold hover:bg-amber-400 active:scale-[0.99] transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="currentColor"
                    d="M21.35 11.1h-9.18v2.98h5.27c-.23 1.48-1.74 4.35-5.27 4.35-3.17 0-5.76-2.63-5.76-5.88s2.59-5.88 5.76-5.88c1.81 0 3.02.77 3.71 1.43l2.53-2.44C16.78 4.13 14.68 3.2 12.17 3.2 7.21 3.2 3.2 7.21 3.2 12.17s4.01 8.97 8.97 8.97c5.18 0 8.61-3.64 8.61-8.77 0-.59-.06-1.04-.14-1.27z"
                  />
                </svg>
                <span>{signingIn ? 'Signing in...' : 'Sign in with Google'}</span>
              </button>

              <div className="pt-2.5 border-t border-white/10 flex items-start gap-2 text-[11px] text-stone-400 leading-relaxed">
                <Lock className="w-3.5 h-3.5 text-stone-500 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  Protected by Firebase Auth &amp; zero-trust Firestore RBAC security rules.
                </span>
              </div>
            </div>
          )}
        </div>
      </main>

      <footer className="relative z-10 py-3 text-center text-[10px] font-mono-tabular tracking-[0.14em] uppercase text-stone-500">
        SONICLET · BY KEXORA
      </footer>
    </div>
  );
}
