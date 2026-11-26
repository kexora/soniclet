import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Download, Laptop, Share, Smartphone, Tablet, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import type { ThemeConfig } from '../types/radio';
import { shouldShowInstallCta, SONICLET_PLAY_STORE_URL } from '../utils/deviceInstall';
import type { UiLocale } from '../utils/i18n';

interface FloatingInstallButtonProps {
  activeTheme: ThemeConfig;
  uiLocale: UiLocale;
}

const DISMISS_STORAGE_KEY = 'soniclet-install-cta-dismissed-v1';

function PlayStoreColorIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      {/* Left blue triangle */}
      <path
        d="M3.609 1.814L13.792 12 3.61 22.186a1.75 1.75 0 0 1-.61-1.33V3.144c0-.517.224-.982.609-1.33Z"
        fill="#4285F4"
      />
      {/* Top green triangle */}
      <path
        d="M17.295 8.497L13.792 12 3.609 1.814a1.76 1.76 0 0 1 2.02-.252l11.666 6.935Z"
        fill="#34A853"
      />
      {/* Right yellow triangle */}
      <path
        d="M20.665 10.502a1.75 1.75 0 0 1 0 2.996l-3.37 2.005L13.792 12l3.503-3.503 3.37 2.005Z"
        fill="#FBBC04"
      />
      {/* Bottom red triangle */}
      <path
        d="M13.792 12l3.503 3.503-11.666 6.935a1.76 1.76 0 0 1-2.02-.252L13.792 12Z"
        fill="#EA4335"
      />
    </svg>
  );
}

export function FloatingInstallButton({
  activeTheme,
  uiLocale,
}: FloatingInstallButtonProps) {
  const {
    deviceInfo,
    isInstallable,
    isInstalled,
    isCheckingInstallState,
    isEmbeddedPreview,
    isIOS,
    install,
    markAsInstalled,
  } = usePWAInstall();

  const [dismissed, setDismissed] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.localStorage.getItem(DISMISS_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [showGuideModal, setShowGuideModal] = useState(false);

  const { palette } = activeTheme;

  const visible = shouldShowInstallCta({
    deviceInfo,
    isCheckingInstallState,
    isInstalled,
    isDismissed: dismissed,
    isInstallable,
    isEmbeddedPreview,
  });

  if (!visible) {
    return null;
  }

  const handleDismiss = () => {
    setDismissed(true);
    try {
      window.localStorage.setItem(DISMISS_STORAGE_KEY, '1');
    } catch {
      // Ignore storage errors
    }
  };

  const handleAlreadyInstalled = () => {
    setShowGuideModal(false);
    markAsInstalled();
  };

  const handlePwaClick = async () => {
    if (isInstallable) {
      const outcome = await install();
      if (outcome === 'accepted') return;
      if (outcome === 'unavailable') {
        setShowGuideModal(true);
      }
      return;
    }
    setShowGuideModal(true);
  };

  const isHi = uiLocale === 'hi';
  const deviceLabel = isHi ? deviceInfo.deviceNameHi : deviceInfo.deviceName;

  const pwaPrimaryText = isHi
    ? `${deviceLabel} पर इंस्टॉल करें`
    : `Install on ${deviceLabel}`;
  const pwaSecondaryText = isHi ? 'सॉनिकलेट ऐप' : 'INSTALL SONICLET APP';

  const playPrimaryText = isHi ? 'Play Store से डाउनलोड करें' : 'Download on Play Store';
  const playSecondaryText = isHi ? 'सॉनिकलेट एंड्रॉइड ऐप' : 'GET SONICLET APP';

  const DeviceIcon =
    deviceInfo.platform === 'iphone'
      ? Smartphone
      : deviceInfo.platform === 'ipad' || deviceInfo.platform === 'android-tablet'
        ? Tablet
        : Laptop;

  const isMacSafari = deviceInfo.platform === 'macos' && deviceInfo.isSafari;

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 8, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        data-testid="floating-install-cta"
        data-install-mode={deviceInfo.mode}
        data-device-platform={deviceInfo.platform}
        className="relative z-20 shrink-0 flex items-center justify-center gap-1.5 px-3 pt-1.5 pb-0.5 xl:fixed xl:left-5 xl:bottom-5 xl:z-30 xl:p-0"
      >
        {deviceInfo.mode === 'playstore' ? (
          <a
            href={SONICLET_PLAY_STORE_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={markAsInstalled}
            data-testid="playstore-download-link"
            aria-label={playPrimaryText}
            className="group inline-flex items-center gap-2 sm:gap-2.5 h-[38px] sm:h-[42px] xl:h-[48px] pl-2 pr-3 sm:pl-2.5 sm:pr-3.5 max-w-[calc(100vw-4.5rem)] rounded-full border backdrop-blur-2xl transition-transform duration-200 hover:scale-[1.03] active:scale-95 focus-visible:outline-none focus-visible:ring-2"
            style={{
              backgroundColor: 'rgba(14, 12, 11, 0.84)',
              borderColor: `${palette.accent}66`,
              boxShadow: `0 10px 28px rgba(0, 0, 0, 0.48), 0 0 0 1px ${palette.accent}22, inset 0 1px 0 rgba(255, 255, 255, 0.14)`,
              color: '#FFFFFF',
            }}
          >
            <span
              className="w-6 h-6 sm:w-7 sm:h-7 xl:w-8 xl:h-8 rounded-full flex items-center justify-center shrink-0"
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.1)',
                border: '1px solid rgba(255, 255, 255, 0.14)',
              }}
            >
              <PlayStoreColorIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 xl:w-[18px] xl:h-[18px]" />
            </span>
            <span className="text-left min-w-0">
              <span
                className={`hidden sm:block text-[9px] font-semibold tracking-[0.1em] uppercase leading-[1.45] ${
                  isHi ? 'font-hindi tracking-[0.03em] normal-case' : 'font-mono-tabular'
                }`}
                style={{ color: palette.textMuted }}
              >
                {playSecondaryText}
              </span>
              <span
                className={`block truncate text-[11px] sm:text-xs font-bold leading-[1.5] sm:-mt-0.5 ${
                  isHi ? 'font-hindi' : 'font-sans'
                }`}
              >
                {playPrimaryText}
              </span>
            </span>
          </a>
        ) : (
          <button
            type="button"
            onClick={() => {
              void handlePwaClick();
            }}
            data-testid="pwa-install-button"
            aria-label={pwaPrimaryText}
            className="group inline-flex items-center gap-2 sm:gap-2.5 h-[38px] sm:h-[42px] xl:h-[48px] pl-2 pr-3 sm:pl-2.5 sm:pr-3.5 max-w-[calc(100vw-4.5rem)] rounded-full border backdrop-blur-2xl transition-transform duration-200 hover:scale-[1.03] active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2"
            style={{
              backgroundColor: 'rgba(14, 12, 11, 0.84)',
              borderColor: `${palette.accent}70`,
              boxShadow: `0 10px 28px rgba(0, 0, 0, 0.48), 0 0 0 1px ${palette.accent}24, inset 0 1px 0 rgba(255, 255, 255, 0.14)`,
              color: '#FFFFFF',
            }}
          >
            <span
              className="w-6 h-6 sm:w-7 sm:h-7 xl:w-8 xl:h-8 rounded-full flex items-center justify-center shrink-0 transition-colors duration-300"
              style={{
                backgroundColor: palette.accent,
                color: palette.accentText,
              }}
            >
              <Download className="w-3 h-3 sm:w-3.5 sm:h-3.5 xl:w-4 xl:h-4 stroke-[2.3]" aria-hidden="true" />
            </span>
            <span className="text-left min-w-0">
              <span
                className={`hidden sm:block text-[9px] font-semibold tracking-[0.11em] uppercase leading-[1.45] ${
                  isHi ? 'font-hindi tracking-[0.03em] normal-case' : 'font-mono-tabular'
                }`}
                style={{ color: palette.textMuted }}
              >
                {pwaSecondaryText}
              </span>
              <span
                className={`block truncate text-[11px] sm:text-xs font-bold leading-[1.5] sm:-mt-0.5 whitespace-nowrap ${
                  isHi ? 'font-hindi' : 'font-sans'
                }`}
              >
                {pwaPrimaryText}
              </span>
            </span>
          </button>
        )}

        <button
          type="button"
          onClick={handleDismiss}
          aria-label={isHi ? 'बंद करें' : 'Dismiss install button'}
          title={isHi ? 'बंद करें' : 'Dismiss'}
          className="w-7 h-7 sm:w-6 sm:h-6 rounded-full inline-flex items-center justify-center border backdrop-blur-xl transition-colors shrink-0 cursor-pointer hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2"
          style={{
            backgroundColor: 'rgba(14, 12, 11, 0.72)',
            borderColor: 'rgba(255, 255, 255, 0.16)',
            color: palette.textMuted,
          }}
        >
          <X className="w-3 h-3" aria-hidden="true" />
        </button>
      </motion.div>

      {/* Guided Install Modal (for Safari on iOS/iPadOS/macOS or preview fallback) */}
      <AnimatePresence>
        {showGuideModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
            onClick={() => setShowGuideModal(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.2 }}
              role="dialog"
              aria-modal="true"
              aria-labelledby="soniclet-install-guide-title"
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-2xl border p-5 backdrop-blur-2xl shadow-2xl"
              style={{
                backgroundColor: 'rgba(18, 15, 14, 0.95)',
                borderColor: `${palette.accent}55`,
                color: '#FFFFFF',
              }}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span
                    className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                    style={{
                      backgroundColor: `${palette.accent}24`,
                      color: palette.accent,
                    }}
                  >
                    <DeviceIcon className="w-5 h-5" aria-hidden="true" />
                  </span>
                  <div>
                    <h3
                      id="soniclet-install-guide-title"
                      className={`text-sm font-bold leading-snug ${isHi ? 'font-hindi' : ''}`}
                    >
                      {pwaPrimaryText}
                    </h3>
                    <p
                      className={`text-[11px] leading-snug ${isHi ? 'font-hindi' : ''}`}
                      style={{ color: palette.textMuted }}
                    >
                      {isHi ? 'Soniclet को ऐप की तरह चलाएं' : 'Launch Soniclet like a native app'}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowGuideModal(false)}
                  aria-label={isHi ? 'बंद करें' : 'Close'}
                  className="p-1.5 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
                  style={{ color: palette.textMuted }}
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              <div
                className={`mt-4 space-y-2.5 text-xs leading-relaxed ${isHi ? 'font-hindi' : ''}`}
                style={{ color: 'rgba(248, 250, 252, 0.88)' }}
              >
                {isIOS ? (
                  <>
                    <p className="flex items-start gap-2">
                      <span
                        className="font-mono-tabular font-bold shrink-0"
                        style={{ color: palette.accent }}
                      >
                        1.
                      </span>
                      <span>
                        {isHi ? (
                          <>
                            Safari में नीचे <strong>Share</strong>{' '}
                            <Share className="inline w-3.5 h-3.5 -mt-0.5" aria-hidden="true" /> बटन
                            पर टैप करें।
                          </>
                        ) : (
                          <>
                            Tap the <strong>Share</strong>{' '}
                            <Share className="inline w-3.5 h-3.5 -mt-0.5" aria-hidden="true" />{' '}
                            button in Safari&apos;s toolbar.
                          </>
                        )}
                      </span>
                    </p>
                    <p className="flex items-start gap-2">
                      <span
                        className="font-mono-tabular font-bold shrink-0"
                        style={{ color: palette.accent }}
                      >
                        2.
                      </span>
                      <span>
                        {isHi ? (
                          <>
                            नीचे स्क्रॉल करें और <strong>Add to Home Screen</strong> चुनें।
                          </>
                        ) : (
                          <>
                            Scroll down and tap <strong>Add to Home Screen</strong>, then tap{' '}
                            <strong>Add</strong>.
                          </>
                        )}
                      </span>
                    </p>
                  </>
                ) : isMacSafari ? (
                  <>
                    <p className="flex items-start gap-2">
                      <span
                        className="font-mono-tabular font-bold shrink-0"
                        style={{ color: palette.accent }}
                      >
                        1.
                      </span>
                      <span>
                        {isHi ? (
                          <>
                            Safari टूलबार में <strong>Share</strong>{' '}
                            <Share className="inline w-3.5 h-3.5 -mt-0.5" aria-hidden="true" /> या{' '}
                            <strong>File</strong> मेनू पर क्लिक करें।
                          </>
                        ) : (
                          <>
                            Click the <strong>Share</strong>{' '}
                            <Share className="inline w-3.5 h-3.5 -mt-0.5" aria-hidden="true" />{' '}
                            icon or open the <strong>File</strong> menu in Safari.
                          </>
                        )}
                      </span>
                    </p>
                    <p className="flex items-start gap-2">
                      <span
                        className="font-mono-tabular font-bold shrink-0"
                        style={{ color: palette.accent }}
                      >
                        2.
                      </span>
                      <span>
                        {isHi ? (
                          <>
                            <strong>Add to Dock</strong> चुनें — Soniclet आपके Mac पर ऐप की तरह जुड़
                            जाएगा।
                          </>
                        ) : (
                          <>
                            Select <strong>Add to Dock</strong> to install Soniclet as a standalone
                            app on your Mac.
                          </>
                        )}
                      </span>
                    </p>
                  </>
                ) : (
                  <>
                    <p className="flex items-start gap-2">
                      <span
                        className="font-mono-tabular font-bold shrink-0"
                        style={{ color: palette.accent }}
                      >
                        1.
                      </span>
                      <span>
                        {isHi ? (
                          <>
                            ब्राउज़र के एड्रेस बार (दाईं ओर) में <strong>Install</strong> आइकन या
                            मेनू (⋮) पर क्लिक करें।
                          </>
                        ) : (
                          <>
                            Click the <strong>Install</strong> icon in your browser&apos;s address
                            bar (or open the browser menu <strong>⋮</strong>).
                          </>
                        )}
                      </span>
                    </p>
                    <p className="flex items-start gap-2">
                      <span
                        className="font-mono-tabular font-bold shrink-0"
                        style={{ color: palette.accent }}
                      >
                        2.
                      </span>
                      <span>
                        {isHi ? (
                          <>
                            <strong>&ldquo;Install Soniclet&rdquo;</strong> चुनें — ऐप तुरंत आपके{' '}
                            {deviceLabel} पर सेव हो जाएगा।
                          </>
                        ) : (
                          <>
                            Select <strong>&ldquo;Install Soniclet&rdquo;</strong> to add it as a
                            standalone app on your {deviceLabel}.
                          </>
                        )}
                      </span>
                    </p>
                  </>
                )}
              </div>

              <div className="mt-5 flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleAlreadyInstalled}
                  className={`flex-1 h-9 rounded-xl text-xs font-medium border transition-colors hover:bg-white/10 cursor-pointer ${
                    isHi ? 'font-hindi' : ''
                  }`}
                  style={{
                    borderColor: 'rgba(255, 255, 255, 0.16)',
                    color: palette.textMuted,
                  }}
                >
                  {isHi ? 'पहले से इंस्टॉल है' : 'Already installed'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowGuideModal(false)}
                  className={`flex-1 h-9 rounded-xl text-xs font-semibold transition-opacity hover:opacity-90 cursor-pointer ${
                    isHi ? 'font-hindi' : ''
                  }`}
                  style={{
                    backgroundColor: palette.accent,
                    color: palette.accentText,
                  }}
                >
                  {isHi ? 'समझ गया' : 'Got it'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
