import { useCallback, useEffect, useState } from 'react';
import {
  checkIsEmbeddedPreview,
  detectDeviceForInstall,
  detectRuntimeInAppContainer,
  SONICLET_ANDROID_PACKAGE_ID,
  type DetectedDeviceInstallInfo,
} from '../utils/deviceInstall';

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

interface RelatedApplication {
  id?: string;
  platform?: string;
  url?: string;
  version?: string;
}

type NavigatorWithPWA = Navigator & {
  standalone?: boolean;
  getInstalledRelatedApps?: () => Promise<RelatedApplication[]>;
};

export const SONICLET_INSTALLED_STORAGE_KEY = 'soniclet-app-installed-v1';

declare global {
  interface Window {
    __SONICLET_DEFERRED_INSTALL_PROMPT__?: BeforeInstallPromptEvent | null;
    __SONICLET_APP_INSTALLED__?: boolean;
  }
}

function readStoredInstalledFlag(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(SONICLET_INSTALLED_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

function writeStoredInstalledFlag(installed: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    if (installed) {
      window.localStorage.setItem(SONICLET_INSTALLED_STORAGE_KEY, '1');
    } else {
      window.localStorage.removeItem(SONICLET_INSTALLED_STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota/privacy mode errors
  }
}

function checkIsRunningAsInstalledApp(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = window.navigator as NavigatorWithPWA;
  const isStandaloneDisplay =
    window.matchMedia?.('(display-mode: standalone)')?.matches === true ||
    window.matchMedia?.('(display-mode: window-controls-overlay)')?.matches === true ||
    window.matchMedia?.('(display-mode: minimal-ui)')?.matches === true ||
    window.matchMedia?.('(display-mode: fullscreen)')?.matches === true ||
    nav.standalone === true;

  const isAndroidAppReferrer =
    typeof document !== 'undefined' &&
    document.referrer.toLowerCase().startsWith('android-app://');

  return (
    isStandaloneDisplay ||
    isAndroidAppReferrer ||
    detectRuntimeInAppContainer() ||
    window.__SONICLET_APP_INSTALLED__ === true
  );
}

function checkHasInitialInstalledState(): boolean {
  if (typeof window === 'undefined') return false;
  if (checkIsRunningAsInstalledApp()) {
    writeStoredInstalledFlag(true);
    return true;
  }
  // If browser already fired beforeinstallprompt before React mounted,
  // the OS/browser confirmed the PWA is NOT currently installed (e.g. user uninstalled it).
  if (window.__SONICLET_DEFERRED_INSTALL_PROMPT__) {
    writeStoredInstalledFlag(false);
    return false;
  }
  return readStoredInstalledFlag();
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(() =>
    typeof window !== 'undefined' ? window.__SONICLET_DEFERRED_INSTALL_PROMPT__ ?? null : null,
  );
  const [isInstalled, setIsInstalled] = useState<boolean>(() => checkHasInitialInstalledState());
  const [isCheckingInstallState, setIsCheckingInstallState] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    if (checkHasInitialInstalledState()) return false;
    const nav = window.navigator as NavigatorWithPWA;
    return typeof nav.getInstalledRelatedApps === 'function';
  });
  const [deviceInfo, setDeviceInfo] = useState<DetectedDeviceInstallInfo>(() =>
    detectDeviceForInstall(),
  );
  const [isEmbeddedPreview] = useState<boolean>(() => checkIsEmbeddedPreview());

  useEffect(() => {
    let active = true;
    const detectedDevice = detectDeviceForInstall();
    setDeviceInfo(detectedDevice);

    if (checkIsRunningAsInstalledApp() || detectedDevice.isInAppWebView) {
      writeStoredInstalledFlag(true);
      setIsInstalled(true);
      setIsCheckingInstallState(false);
    } else if (window.__SONICLET_DEFERRED_INSTALL_PROMPT__) {
      // Browser fired beforeinstallprompt => app is definitely NOT currently installed
      writeStoredInstalledFlag(false);
      setIsInstalled(false);
      setDeferredPrompt(window.__SONICLET_DEFERRED_INSTALL_PROMPT__);
    }

    // Query browser API to detect already-installed PWA or Android Play Store app
    const nav = window.navigator as NavigatorWithPWA;
    if (typeof nav.getInstalledRelatedApps === 'function') {
      nav
        .getInstalledRelatedApps()
        .then((relatedApps) => {
          if (!active) return;
          const hasRelatedAppInstalled = Array.isArray(relatedApps) && relatedApps.some((app) => {
            if (!app) return false;
            return (
              app.id === SONICLET_ANDROID_PACKAGE_ID ||
              app.platform === 'webapp' ||
              app.platform === 'play'
            );
          });
          if (hasRelatedAppInstalled) {
            writeStoredInstalledFlag(true);
            setIsInstalled(true);
          }
        })
        .catch(() => {
          // Gracefully ignore when browser restricts getInstalledRelatedApps (e.g. cross-origin iframe)
        })
        .finally(() => {
          if (active) {
            setIsCheckingInstallState(false);
          }
        });
    } else {
      setIsCheckingInstallState(false);
    }

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      const promptEvent = e as BeforeInstallPromptEvent;
      window.__SONICLET_DEFERRED_INSTALL_PROMPT__ = promptEvent;
      window.__SONICLET_APP_INSTALLED__ = false;
      // If user uninstalled Soniclet later, Chrome fires beforeinstallprompt again — clear stale flag
      writeStoredInstalledFlag(false);
      setIsInstalled(false);
      setDeferredPrompt(promptEvent);
    };

    const handleAppInstalled = () => {
      window.__SONICLET_DEFERRED_INSTALL_PROMPT__ = null;
      window.__SONICLET_APP_INSTALLED__ = true;
      writeStoredInstalledFlag(true);
      setDeferredPrompt(null);
      setIsInstalled(true);
    };

    const handleResize = () => {
      setDeviceInfo(detectDeviceForInstall());
    };

    const mediaQuery = window.matchMedia?.('(display-mode: standalone)');
    const handleDisplayModeChange = (ev: MediaQueryListEvent) => {
      if (ev.matches) {
        writeStoredInstalledFlag(true);
        setIsInstalled(true);
      }
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    window.addEventListener('resize', handleResize);
    mediaQuery?.addEventListener?.('change', handleDisplayModeChange);

    return () => {
      active = false;
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
      window.removeEventListener('resize', handleResize);
      mediaQuery?.removeEventListener?.('change', handleDisplayModeChange);
    };
  }, []);

  const markAsInstalled = useCallback(() => {
    window.__SONICLET_APP_INSTALLED__ = true;
    writeStoredInstalledFlag(true);
    setDeferredPrompt(null);
    setIsInstalled(true);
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
        window.__SONICLET_APP_INSTALLED__ = true;
        writeStoredInstalledFlag(true);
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
    isCheckingInstallState,
    isEmbeddedPreview,
    isIOS: deviceInfo.isIOS,
    install,
    markAsInstalled,
  };
}
