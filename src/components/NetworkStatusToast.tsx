import { AnimatePresence, motion } from 'motion/react';
import { RefreshCw, Wifi, WifiOff, X, Gauge } from 'lucide-react';
import type { NetworkHealthKind } from '../utils/networkMonitor';
import { getUiStrings, type UiLocale } from '../utils/i18n';

interface NetworkStatusToastProps {
  status: NetworkHealthKind;
  showRecoveredToast: boolean;
  dismissed: boolean;
  accentColor: string;
  uiLocale: UiLocale;
  onRetry: () => void;
  onDismiss: () => void;
}

export function NetworkStatusToast({
  status,
  showRecoveredToast,
  dismissed,
  accentColor,
  uiLocale,
  onRetry,
  onDismiss,
}: NetworkStatusToastProps) {
  const t = getUiStrings(uiLocale);
  const isOffline = status === 'offline';
  const isSlow = status === 'slow';
  const isVisible = (isOffline || isSlow || showRecoveredToast) && !dismissed;

  const title = isOffline
    ? t.networkOfflineTitle
    : isSlow
      ? t.networkSlowTitle
      : t.networkBackOnlineTitle;

  const subtitle = isOffline
    ? t.networkOfflineSubtitle
    : isSlow
      ? t.networkSlowSubtitle
      : t.networkBackOnlineSubtitle;

  const borderTint = isOffline
    ? 'rgba(248, 113, 113, 0.55)'
    : isSlow
      ? 'rgba(251, 191, 36, 0.55)'
      : 'rgba(52, 211, 153, 0.5)';

  const iconBg = isOffline
    ? 'rgba(239, 68, 68, 0.2)'
    : isSlow
      ? 'rgba(245, 158, 11, 0.2)'
      : 'rgba(16, 185, 129, 0.2)';

  const iconColor = isOffline ? '#FCA5A5' : isSlow ? '#FCD34D' : '#6EE7B7';

  return (
    <AnimatePresence>
      {isVisible && (
        <>
          {/* Subtle atmospheric blur-overlay when completely offline */}
          {isOffline && (
            <motion.div
              key="offline-blur-veil"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.28 }}
              aria-hidden="true"
              className="fixed inset-0 z-40 pointer-events-none backdrop-blur-[3px]"
              style={{
                background:
                  'radial-gradient(circle at 50% 20%, rgba(15, 11, 10, 0.35), rgba(10, 8, 7, 0.62))',
              }}
            />
          )}

          <motion.div
            key={`network-toast-${isOffline ? 'offline' : isSlow ? 'slow' : 'online'}`}
            role={isOffline ? 'alert' : 'status'}
            aria-live={isOffline ? 'assertive' : 'polite'}
            data-testid="network-status-toast"
            data-network-state={isOffline ? 'offline' : isSlow ? 'slow' : 'online'}
            initial={{ opacity: 0, y: -16, scale: 0.96, filter: 'blur(8px)' }}
            animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: -14, scale: 0.96, filter: 'blur(8px)' }}
            transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
            className="fixed top-[4.25rem] sm:top-[4.75rem] left-1/2 -translate-x-1/2 z-50 w-[min(92vw,420px)] px-1 pointer-events-auto"
          >
            <div
              className="flex items-center gap-3 px-3.5 py-2.5 rounded-2xl border backdrop-blur-2xl backdrop-saturate-150 shadow-2xl"
              style={{
                backgroundColor: 'rgba(18, 14, 13, 0.86)',
                borderColor: borderTint,
                boxShadow: `0 18px 46px rgba(0, 0, 0, 0.58), inset 0 1px 0 rgba(255, 255, 255, 0.12)`,
              }}
            >
              <span
                className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                style={{ backgroundColor: iconBg, color: iconColor }}
                aria-hidden="true"
              >
                {isOffline ? (
                  <WifiOff className="w-4 h-4" />
                ) : isSlow ? (
                  <Gauge className="w-4 h-4" />
                ) : (
                  <Wifi className="w-4 h-4" />
                )}
              </span>

              <div className="min-w-0 flex-1 text-left">
                <p
                  className={`text-xs sm:text-sm font-semibold leading-tight text-white ${
                    uiLocale === 'hi' ? 'font-hindi' : 'font-sans'
                  }`}
                >
                  {title}
                </p>
                <p
                  className={`text-[11px] sm:text-xs leading-snug text-white/75 mt-0.5 truncate ${
                    uiLocale === 'hi' ? 'font-hindi' : 'font-sans'
                  }`}
                >
                  {subtitle}
                </p>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {(isOffline || isSlow) && (
                  <button
                    type="button"
                    onClick={onRetry}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[34px] rounded-xl text-[11px] font-semibold transition-colors cursor-pointer hover:brightness-110 active:scale-95 focus-visible:outline-none focus-visible:ring-2 whitespace-nowrap shrink-0"
                    style={{
                      backgroundColor: `${accentColor}26`,
                      color: '#FFFFFF',
                      border: `1px solid ${accentColor}66`,
                    }}
                  >
                    <RefreshCw className="w-3 h-3" aria-hidden="true" />
                    <span>{t.retryConnection}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={onDismiss}
                  aria-label={t.dismissNotification}
                  className="p-1.5 min-w-[34px] min-h-[34px] rounded-xl flex items-center justify-center text-white/65 hover:text-white hover:bg-white/10 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
