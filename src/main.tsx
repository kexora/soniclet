import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import type { BeforeInstallPromptEvent } from './hooks/usePWAInstall.ts';
import './index.css';

// Capture beforeinstallprompt as early as possible so React never misses it on fast loads
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e: Event) => {
    e.preventDefault();
    window.__SONICLET_DEFERRED_INSTALL_PROMPT__ = e as BeforeInstallPromptEvent;
    window.__SONICLET_APP_INSTALLED__ = false;
  });

  window.addEventListener('appinstalled', () => {
    window.__SONICLET_DEFERRED_INSTALL_PROMPT__ = null;
    window.__SONICLET_APP_INSTALLED__ = true;
    try {
      window.localStorage.setItem('soniclet-app-installed-v1', '1');
    } catch {
      // Ignore storage errors
    }
  });

  const isAdminPath = /^\/admin(\/|$)/i.test(window.location.pathname);

  if (!import.meta.env.PROD || isAdminPath) {
    // Unregister any old SW in dev preview or /admin so stale cached bundles never appear
    if ('serviceWorker' in navigator) {
      void navigator.serviceWorker
        .getRegistrations()
        .then((registrations) => Promise.all(registrations.map((reg) => reg.unregister())))
        .catch(() => undefined);
    }
  } else {
    // Register PWA service worker for standalone installation & offline shell caching
    registerSW({ immediate: true });
  }
}

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>,
);
