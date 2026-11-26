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

  // Register PWA service worker for standalone installation & offline shell caching
  registerSW({ immediate: true });
}

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>,
);
