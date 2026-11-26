import { useCallback, useEffect, useState } from 'react';
import {
  detectDeviceForInstall,
  type DetectedDeviceInstallInfo,
} from '../utils/deviceInstall';

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

declare global {
  interface Window {
    __SONICLET_DEFERRED_INSTALL_PROMPT__?: BeforeInstallPromptEvent | null;
  }
}

function checkIsStandaloneMode(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia?.('(display-mode: standalone)')?.matches === true ||
    window.matchMedia?.('(display-mode: window-controls-overlay)')?.matches === true ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(() =>
    typeof window !== 'undefined' ? window.__SONICLET_DEFERRED_INSTALL_PROMPT__ ?? null : null,
  );
  const [isInstalled, setIsInstalled] = useState<boolean>(() => checkIsStandaloneMode());
  const [deviceInfo, setDeviceInfo] = useState<DetectedDeviceInstallInfo>(() =>
    detectDeviceForInstall(),
  );

  useEffect(() => {
    setIsInstalled(checkIsStandaloneMode());
    setDeviceInfo(detectDeviceForInstall());

    if (window.__SONICLET_DEFERRED_INSTALL_PROMPT__) {
      setDeferredPrompt(window.__SONICLET_DEFERRED_INSTALL_PROMPT__);
    }

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      const promptEvent = e as BeforeInstallPromptEvent;
      window.__SONICLET_DEFERRED_INSTALL_PROMPT__ = promptEvent;
      setDeferredPrompt(promptEvent);
    };

    const handleAppInstalled = () => {
      window.__SONICLET_DEFERRED_INSTALL_PROMPT__ = null;
      setDeferredPrompt(null);
      setIsInstalled(true);
    };

    const handleResize = () => {
      setDeviceInfo(detectDeviceForInstall());
    };

    const mediaQuery = window.matchMedia?.('(display-mode: standalone)');
    const handleDisplayModeChange = (ev: MediaQueryListEvent) => {
      if (ev.matches) setIsInstalled(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    window.addEventListener('resize', handleResize);
    mediaQuery?.addEventListener?.('change', handleDisplayModeChange);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
      window.removeEventListener('resize', handleResize);
      mediaQuery?.removeEventListener?.('change', handleDisplayModeChange);
    };
  }, []);

  const install = useCallback(async (): Promise<'accepted' | 'dismissed' | 'unavailable'> => {
    const promptEvent = deferredPrompt ?? window.__SONICLET_DEFERRED_INSTALL_PROMPT__ ?? null;
    if (!promptEvent) return 'unavailable';
    try {
      await promptEvent.prompt();
      const { outcome } = await promptEvent.userChoice;
      window.__SONICLET_DEFERRED_INSTALL_PROMPT__ = null;
      setDeferredPrompt(null);
      if (outcome === 'accepted') {
        setIsInstalled(true);
        return 'accepted';
      }
      return 'dismissed';
    } catch {
      return 'unavailable';
    }
  }, [deferredPrompt]);

  return {
    deviceInfo,
    isInstallable: Boolean(deferredPrompt),
    isInstalled,
    isIOS: deviceInfo.isIOS,
    install,
  };
}
