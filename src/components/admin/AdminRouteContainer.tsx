import { useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { verifyAdminAccess } from '../../firebase/catalogService';
import { auth, googleProvider } from '../../firebase/config';
import type { ThemeId } from '../../types/radio';
import { AdminLoginView } from './AdminLoginView';
import { AdminPanel } from './AdminPanel';

interface AdminRouteContainerProps {
  liveCountsByTheme: Record<string, number>;
  totalLiveListeners: number;
  onBackToRadio: (themeId?: ThemeId) => void;
}

export function AdminRouteContainer({
  liveCountsByTheme,
  totalLiveListeners,
  onBackToRadio,
}: AdminRouteContainerProps) {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [signingIn, setSigningIn] = useState(false);
  const [adminState, setAdminState] = useState<{
    checked: boolean;
    isAdmin: boolean;
    role: 'superadmin' | 'admin' | null;
  }>({ checked: false, isAdmin: false, role: null });
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      if (!active) return;
      setUser(nextUser);
      setErrorMessage(null);

      if (!nextUser) {
        setAdminState({ checked: true, isAdmin: false, role: null });
        setAuthLoading(false);
        return;
      }

      setAuthLoading(true);
      try {
        const res = await verifyAdminAccess(nextUser);
        if (!active) return;
        setAdminState({ checked: true, isAdmin: res.isAdmin, role: res.role });
      } catch (err) {
        if (!active) return;
        setAdminState({ checked: true, isAdmin: false, role: null });
        setErrorMessage(
          err instanceof Error ? err.message : 'Unable to verify administrator privileges.',
        );
      } finally {
        if (active) setAuthLoading(false);
      }
    });

    return () => {
      active = false;
      unsub();
    };
  }, []);

  const handleGoogleSignIn = async () => {
    setErrorMessage(null);
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/popup-closed-by-user') {
        setErrorMessage('Sign-in popup was closed before completing login.');
      } else if (code === 'auth/unauthorized-domain') {
        setErrorMessage(
          'This domain is not yet allowlisted in Firebase Auth. Please add it under Firebase Console → Authentication → Settings → Authorized domains.',
        );
      } else {
        setErrorMessage(err instanceof Error ? err.message : 'Google Sign-In failed.');
      }
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    setErrorMessage(null);
    await signOut(auth);
  };

  if (user && adminState.checked && adminState.isAdmin && adminState.role) {
    return (
      <AdminPanel
        user={user}
        adminRole={adminState.role}
        liveCountsByTheme={liveCountsByTheme}
        totalLiveListeners={totalLiveListeners}
        onSignOut={handleSignOut}
        onBackToRadio={onBackToRadio}
      />
    );
  }

  return (
    <AdminLoginView
      authLoading={authLoading}
      signingIn={signingIn}
      user={user}
      accessDenied={Boolean(user && adminState.checked && !adminState.isAdmin)}
      errorMessage={errorMessage}
      onGoogleSignIn={handleGoogleSignIn}
      onSignOut={handleSignOut}
      onBackToRadio={() => onBackToRadio()}
    />
  );
}
