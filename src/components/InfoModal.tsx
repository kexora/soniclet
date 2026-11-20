import { useEffect } from 'react';
import { X } from 'lucide-react';
import type { ThemeConfig } from '../types/radio';
import { acquireScrollLock } from '../utils/scrollLock';

interface InfoModalProps {
  tab: 'about' | 'faq' | 'support' | null;
  theme: ThemeConfig;
  onClose: () => void;
  onOpenPlaylists: () => void;
}

export function InfoModal({ tab, theme, onClose, onOpenPlaylists }: InfoModalProps) {
  useEffect(() => {
    if (!tab) return;
    const release = acquireScrollLock();
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => {
      release();
      document.removeEventListener('keydown', handleKey);
    };
  }, [tab, onClose]);

  if (!tab) return null;
  const { palette } = theme;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="info-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="w-full max-w-lg max-h-[88vh] overflow-y-auto overscroll-contain no-scrollbar rounded-2xl border p-5 sm:p-6 shadow-2xl"
        style={{
          backgroundColor: palette.surface,
          borderColor: palette.border,
          color: palette.textPrimary,
        }}
      >
        <div className="flex items-center justify-between gap-4 pb-3 border-b" style={{ borderColor: palette.border }}>
          <h2 id="info-modal-title" className="text-lg font-bold font-display">
            {tab === 'about' && 'About Soniclet'}
            {tab === 'faq' && 'Frequently Asked Questions'}
            {tab === 'support' && 'Support & Playlist Setup'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="p-1.5 rounded-lg cursor-pointer hover:bg-white/10"
            style={{ color: palette.textMuted }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-4 space-y-3 text-sm leading-relaxed" style={{ color: palette.textMuted }}>
          {tab === 'about' && (
            <>
              <p style={{ color: palette.textPrimary }}>
                Soniclet by Kexora turns curated YouTube Music playlists into 7 atmospheric radio stations — from all-night NH 48 bus rides to vintage Sunday mornings and late-night office sprints.
              </p>
              <p>
                Enable Auto-Switch Preferences to let the station automatically rotate themes based on your time-of-day schedule, song intervals, or mood &amp; skip/like affinity.
              </p>
            </>
          )}

          {tab === 'faq' && (
            <div className="space-y-3">
              <div>
                <h3 className="font-semibold text-sm" style={{ color: palette.textPrimary }}>
                  How do I connect my own YT Music playlists?
                </h3>
                <p className="mt-0.5">
                  Click Playlists in the top bar, paste any Public or Unlisted YouTube / YT Music playlist link for any theme, and click Fetch &amp; Save. Songs load directly from our backend resolver.
                </p>
              </div>
              <div>
                <h3 className="font-semibold text-sm" style={{ color: palette.textPrimary }}>
                  How does ad-free / ad-minimal playback work?
                </h3>
                <p className="mt-0.5">
                  We route embedded audio through privacy-enhanced youtube-nocookie embeds with zero player chrome, plus direct HTML5 audio stream support when direct audio URLs are attached.
                </p>
              </div>
              <div>
                <h3 className="font-semibold text-sm" style={{ color: palette.textPrimary }}>
                  How does automatic theme switching work?
                </h3>
                <p className="mt-0.5">
                  Open Auto-Switch in the top bar to pick Smart Clock (morning/workday/evening/night), Every N Songs rotation, or Mood &amp; Affinity learning from your Likes and Skips.
                </p>
              </div>
            </div>
          )}

          {tab === 'support' && (
            <>
              <p style={{ color: palette.textPrimary }}>
                Want 100% custom playlists and zero ads across all 7 stations?
              </p>
              <p>
                Open the Playlists &amp; Setup panel to see the exact checklist of links and optional keys needed for your deployment.
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenPlaylists();
                  }}
                  className="px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer"
                  style={{
                    backgroundColor: palette.accent,
                    color: palette.accentText,
                  }}
                >
                  Open Playlists &amp; Setup Checklist
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
