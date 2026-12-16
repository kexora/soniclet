import { useCallback, useEffect, useState } from 'react';
import type { ThemeId } from '../../types/radio';
import {
  formatAdminError,
  getAdminStatus,
  loginAdmin,
  logoutAdmin,
  verifyAdminSession,
  type AdminSessionResponse,
  type AdminStatusResponse,
} from '../../utils/adminApi';
import { AdminLoginView } from './AdminLoginView';
import { AdminPanel } from './AdminPanel';

interface AdminRouteContainerProps {
  liveCountsByTheme: Record<string, number>;
  totalLiveListeners: number;
  onBackToRadio: (themeId?: ThemeId, options?: { replace?: boolean }) => void;
}

export function AdminRouteContainer({
  liveCountsByTheme,
  totalLiveListeners,
  onBackToRadio,
}: AdminRouteContainerProps) {
  const [status, setStatus] = useState<AdminStatusResponse | null>(null);
  const [session, setSession] = useState<AdminSessionResponse | null>(null);
  const [missingVars, setMissingVars] = useState<string[]>([]);
  const [authConfigured, setAuthConfigured] = useState<boolean | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [signingIn, setSigningIn] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const checkSession = useCallback(async () => {
    setAuthLoading(true);
    try {
      const [statusRes, sessionRes] = await Promise.allSettled([
        getAdminStatus(),
        verifyAdminSession(),
      ]);

      const serverStatus = statusRes.status === 'fulfilled' ? statusRes.value : null;
      const activeSession = sessionRes.status === 'fulfilled' ? sessionRes.value : null;

      if (!serverStatus && !activeSession) {
        const reason =
          statusRes.status === 'rejected'
            ? statusRes.reason
            : sessionRes.status === 'rejected'
              ? sessionRes.reason
              : null;
        setErrorMessage(formatAdminError(reason, 'Unable to reach admin status endpoint.'));
        setSession(null);
        return;
      }

      if (serverStatus) setStatus(serverStatus);

      const resolvedMissing = activeSession?.missing ?? serverStatus?.missing ?? [];
      setMissingVars(resolvedMissing);

      const resolvedConfigured =
        typeof activeSession?.configured === 'boolean'
          ? activeSession.configured
          : serverStatus?.authConfigured ?? null;
      setAuthConfigured(resolvedConfigured);

      setSession(activeSession?.authenticated ? activeSession : null);
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    void checkSession();
  }, [checkSession]);

  const handleLogin = async (adminId: string, password: string) => {
    setErrorMessage(null);
    setSigningIn(true);
    try {
      await loginAdmin(adminId, password);
      const verified = await verifyAdminSession();
      setMissingVars(verified.missing ?? []);
      setSession(verified.authenticated ? verified : null);
    } catch (err) {
      setErrorMessage(formatAdminError(err, 'Invalid Admin ID or Password.'));
      setSession(null);
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    setErrorMessage(null);
    await logoutAdmin();
    setSession(null);
  };

  if (session?.authenticated) {
    return (
      <AdminPanel
        session={session}
        liveCountsByTheme={liveCountsByTheme}
        totalLiveListeners={totalLiveListeners}
        onSignOut={() => void handleSignOut()}
        onSessionExpired={() => {
          setSession(null);
          setErrorMessage('Session expired. Please sign in again.');
        }}
        onBackToRadio={(themeId) => onBackToRadio(themeId)}
      />
    );
  }

  return (
    <AdminLoginView
      authLoading={authLoading}
      signingIn={signingIn}
      status={status}
      authConfigured={authConfigured}
      missingVars={missingVars}
      errorMessage={errorMessage}
      onLogin={handleLogin}
      onBackToRadio={() => onBackToRadio(undefined, { replace: true })}
    />
  );
}
