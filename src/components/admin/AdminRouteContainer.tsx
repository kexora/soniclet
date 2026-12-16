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
  const [authLoading, setAuthLoading] = useState(true);
  const [signingIn, setSigningIn] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const checkSession = useCallback(async () => {
    setAuthLoading(true);
    try {
      const serverStatus = await getAdminStatus();
      setStatus(serverStatus);
      if (!serverStatus.authConfigured) {
        setSession(null);
        return;
      }
      try {
        const activeSession = await verifyAdminSession();
        setSession(activeSession.authenticated ? activeSession : null);
      } catch {
        setSession(null);
      }
    } catch (err) {
      setErrorMessage(formatAdminError(err, 'Unable to reach admin status endpoint.'));
      setSession(null);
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
      setSession(verified);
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
      errorMessage={errorMessage}
      onLogin={handleLogin}
      onBackToRadio={() => onBackToRadio(undefined, { replace: true })}
    />
  );
}
