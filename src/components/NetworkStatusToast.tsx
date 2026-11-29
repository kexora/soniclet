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
    ? 'rgba(248, 113, 113, 0.52)'
    : isSlow
      ? 'rgba(251, 191, 36, 0.52)'
      : 'rgba(52, 211, 153, 0.48)';

  const iconBg = isOffline
    ? 'rgba(239, 68, 68, 0.24)'
    : isSlow
      ? 'rgba(245, 158, 11, 0.24)'
      : 'rgba(16, 185, 129, 0.24)';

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
              transition={{ duration: 0.25 }}
              aria-hidden="true"
              className="fixed inset-0 z-40 pointer-events-none backdrop-blur-[2px]"
              style={{
                background:
                  'radial-gradient(circle at 50% 20%, rgba(15, 11, 10, 0.28), rgba(10, 8, 7, 0.52))',
              }}
            />
          )}

          {/* Compact Dynamic-Island style glass capsule positioned cleanly below the 2-row mobile TopBar */}
          <motion.div
            key={`network-toast-${isOffline ? 'offline' : isSlow ? 'slow' : 'online'}`}
            role={isOffline ? 'alert' : 'status'}
            aria-live={isOffline ? 'assertive' : 'polite'}
            data-testid="network-status-toast"
            data-network-state={isOffline ? 'offline' : isSlow ? 'slow' : 'online'}
            initial={{ opacity: 0, y: -12, scale: 0.92, filter: 'blur(8px)' }}
            animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: -10, scale: 0.93, filter: 'blur(8px)' }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="fixed top-[5.65rem] sm:top-[5.85rem] lg:top-[3.65rem] left-1/2 -translate-x-1/2 z-40 max-w-[calc(100vw-1.25rem)] pointer-events-auto"
          >
            <div
              className="apple-glass-pill inline-flex items-center gap-2 h-[36px] sm:h-[38px] pl-1.5 pr-1.5 sm:pl-2 sm:pr-2 rounded-full border shadow-2xl"
              style={{
                borderColor: borderTint,
                boxShadow:
                  '0 14px 34px rgba(0, 0, 0, 0.46), 0 4px 12px rgba(0, 0, 0, 0.24), inset 0 1px 1px rgba(255, 255, 255, 0.32)',
              }}
            >
              <span
                className="w-6 h-6 sm:w-6.5 sm:h-6.5 rounded-full flex items-center justify-center shrink-0"
                style={{ backgroundColor: iconBg, color: iconColor }}
                aria-hidden="true"
              >
                {isOffline ? (
                  <WifiOff className="w-3.5 h-3.5" />
                ) : isSlow ? (
                  <Gauge className="w-3.5 h-3.5" />
                ) : (
                  <Wifi className="w-3.5 h-3.5" />
                )}
              </span>

              <div className="min-w-0 flex items-center gap-1.5 text-left pr-0.5">
                <span
                  className={`text-[11px] sm:text-xs font-semibold leading-none text-white whitespace-nowrap ${
                    uiLocale === 'hi' ? 'font-hindi' : 'font-sans'
                  }`}
                >
                  {title}
                </span>
                <span
                  aria-hidden="true"
                  className="hidden sm:inline text-white/35 text-xs leading-none"
                >
                  ·
                </span>
                <span
                  className={`hidden sm:inline text-[11px] text-white/75 truncate max-w-[210px] leading-none ${
                    uiLocale === 'hi' ? 'font-hindi' : 'font-sans'
                  }`}
                >
                  {subtitle}
                </span>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {(isOffline || isSlow) && (
                  <button
                    type="button"
                    onClick={onRetry}
                    className={`inline-flex items-center gap-1 h-[26px] px-2.5 rounded-full text-[10.5px] font-semibold transition-all cursor-pointer hover:brightness-110 active:scale-95 focus-visible:outline-none focus-visible:ring-2 whitespace-nowrap shrink-0 ${
                      uiLocale === 'hi' ? 'font-hindi' : 'font-sans'
                    }`}
                    style={{
                      backgroundColor: `${accentColor}30`,
                      color: '#FFFFFF',
                      border: `1px solid ${accentColor}75`,
                    }}
                  >
                    <RefreshCw className="w-2.5 h-2.5" aria-hidden="true" />
                    <span>{t.retryConnection}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={onDismiss}
                  aria-label={t.dismissNotification}
                  className="w-6 h-6 rounded-full flex items-center justify-center text-white/65 hover:text-white hover:bg-white/12 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2"
                >
                  <X className="w-3 h-3" aria-hidden="true" />
                </button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
