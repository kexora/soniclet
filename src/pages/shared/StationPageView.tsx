import { useState } from 'react';
import { Volume2 } from 'lucide-react';
import { InfoModal } from '../../components/InfoModal';
import { PlaylistManagerModal } from '../../components/PlaylistManagerModal';
import { PreferencesModal } from '../../components/PreferencesModal';
import type {
  MoodTag,
  ThemeConfig,
  ThemeId,
  ThemePagePlaylistConfig,
  ThemePlaylistOverride,
  ThemePlaylistSlot,
  TrackItem,
  UserPreferences,
} from '../../types/radio';
import { getLocalizedThemeCopy, getUiStrings, type UiLocale } from '../../utils/i18n';

export interface StationPageProps {
  theme: ThemeConfig;
  allThemes: ThemeConfig[];
  listenersAboard: number;
  uiLocale: UiLocale;
  pageConfig: ThemePagePlaylistConfig;
  allOverrides: Partial<Record<ThemeId, ThemePlaylistOverride>>;
  preferences: UserPreferences;
  rawTrackCount: number;
  tracks: TrackItem[];
  currentTrackIndex: number;
  availableLanguages: Array<{ language: string; count: number }>;
  availableThemeMoods: Array<{ mood: MoodTag; count: number }>;
  effectiveLanguage: string | 'all';
  effectiveMood: MoodTag | 'all';
  playlistSourceLabel: string;
  isPlaying: boolean;
  currentSec: number;
  durationSec: number;
  volume: number;
  tracksPlayedInTheme: number;
  autoSwitchBanner: string | null;
  sfxPulse: boolean;
  rainEnabled: boolean;
  hasApiKeyOnServer: boolean;
  onSelectTheme: (themeId: ThemeId) => void;
  onSelectLanguage: (lang: string | 'all') => void;
  onSelectMood: (mood: MoodTag | 'all') => void;
  onChangeUiLocale: (locale: UiLocale) => void;
  onSfxClick: () => void;
  onToggleRain: () => void;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: (forceNextTheme?: boolean) => void;
  onSelectTrack: (idx: number) => void;
  onSeek: (sec: number) => void;
  onVolumeChange: (vol: number) => void;
  onToggleShuffle: () => void;
  onFeedback: (action: 'like' | 'skip') => void;
  onChangePreferences: (prefs: UserPreferences) => void;
  onSavePageSlot: (slot: ThemePlaylistSlot) => Promise<void>;
  onDeletePageSlot: (slotKey: string) => Promise<void>;
  onResetPagePlaylists: () => Promise<void>;
}

function RainCloudIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M6.8 14.5H17.6C19.5 14.5 21 13 21 11.1C21 9.4 19.8 8 18.1 7.7C17.5 5 15.1 3 12.2 3C9.1 3 6.5 5.4 6.2 8.4C4.4 8.7 3 10.2 3 12.1C3 13.5 4.1 14.5 6.8 14.5Z"
        stroke="currentColor"
        strokeWidth="1.85"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M8.5 17.5L7.4 20.4M12.5 17.5L11.4 20.8M16.5 17.5L15.4 20.4"
        stroke="currentColor"
        strokeWidth="1.85"
        strokeLinecap="round"
      />
    </svg>
  );
}

function StormBoltIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M13.2 2.5L5.5 13H11.6L10.5 21.5L18.5 10.8H12.4L13.2 2.5Z"
        fill="currentColor"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function splitHeroTitleLines(title: string): [string, string | null] {
  const parts = title.trim().split(/\s+/);
  if (parts.length <= 1) return [title, null];
  const lastWord = parts.pop()!;
  return [parts.join(' '), lastWord];
}

function getVisualGlyphLength(text: string): number {
  return text.replace(/\p{M}/gu, '').length;
}

export function StationPageView({
  theme,
  uiLocale,
  pageConfig,
  preferences,
  sfxPulse,
  rainEnabled,
  hasApiKeyOnServer,
  onSfxClick,
  onToggleRain,
  onNext,
  onChangePreferences,
  onSavePageSlot,
  onDeletePageSlot,
  onResetPagePlaylists,
}: StationPageProps) {
  const [prefsOpen, setPrefsOpen] = useState(false);
  const [playlistsOpen, setPlaylistsOpen] = useState(false);
  const [infoTab, setInfoTab] = useState<'about' | 'faq' | 'support' | null>(null);
  const { palette } = theme;
  const t = getUiStrings(uiLocale);
  const localizedTheme = getLocalizedThemeCopy(theme, uiLocale);
  const [titleLine1, titleLine2] = splitHeroTitleLines(localizedTheme.heroTitle);
  const longestLineChars = Math.max(
    getVisualGlyphLength(titleLine1),
    titleLine2 ? getVisualGlyphLength(titleLine2) : 0
  );
  const heroFontSize =
    uiLocale === 'hi'
      ? longestLineChars > 6
        ? 'clamp(3.9rem, 16.5vw, 8.0rem)'
        : 'clamp(4.65rem, 19.5vw, 9.2rem)'
      : longestLineChars > 7
        ? 'clamp(3.2rem, 12.6vw, 7.4rem)'
        : 'clamp(4.5rem, 19vw, 8.8rem)';

  return (
    <>
      <div className="w-full max-w-[900px] mx-auto flex-1 min-h-0 flex flex-col items-center justify-between text-center">
        {/* Centered Oversized 2-Line Stacked Hero Title */}
        <div className="flex-1 min-h-0 w-full flex items-center justify-center py-2">
          <h1
            className={`tracking-tight select-none ${
              uiLocale === 'hi'
                ? 'font-hindi font-black leading-[1.06]'
                : 'font-display font-extrabold uppercase leading-[0.94]'
            }`}
            style={{
              fontSize: heroFontSize,
              color: '#FFFFFF',
              textShadow: `0 5px 0 ${palette.heroShadow}, 0 18px 42px rgba(0,0,0,0.78)`,
            }}
            data-testid="hero-title"
          >
            <span className="block">{titleLine1}</span>
            {titleLine2 && <span className="block">{titleLine2}</span>}
          </h1>
        </div>

        {/* Bottom-Anchored Action Buttons (Horn/SFX + Rain) sitting cleanly above PlayerDock */}
        <div className="shrink-0 pt-2 pb-1 sm:pb-2 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={onSfxClick}
            data-testid="hero-sfx-button"
            className={`inline-flex items-center gap-2.5 sm:gap-3 px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-full border backdrop-blur-xl transition-all duration-300 cursor-pointer focus-visible:outline-none focus-visible:ring-2 shadow-xl ${
              sfxPulse ? 'scale-95' : 'hover:scale-[1.02]'
            }`}
            style={{
              backgroundColor: 'rgba(18, 15, 14, 0.72)',
              borderColor: palette.accent,
              color: palette.textPrimary,
            }}
            aria-label={t.playSfxAria(localizedTheme.sfxPrimaryLabel)}
          >
            <span
              className="w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center shrink-0 transition-colors duration-300"
              style={{ backgroundColor: palette.accent, color: palette.accentText }}
            >
              <Volume2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
            </span>
            <span className="text-left leading-tight">
              <span
                className={`block text-xs sm:text-sm font-bold ${
                  uiLocale === 'hi' ? 'font-hindi' : 'font-sans'
                }`}
              >
                {localizedTheme.sfxPrimaryLabel}
              </span>
              <span
                className={`block text-[9px] sm:text-[10px] ${
                  uiLocale === 'hi'
                    ? 'font-hindi tracking-[0.06em]'
                    : 'font-mono-tabular tracking-[0.15em]'
                }`}
                style={{ color: palette.textMuted }}
              >
                {localizedTheme.sfxSecondaryLabel}
              </span>
            </span>
          </button>

          {/* Gentle Monsoon Rain + Clouds + Lightning Toggle Button */}
          <button
            type="button"
            onClick={onToggleRain}
            data-testid="hero-rain-button"
            aria-pressed={rainEnabled}
            aria-label={t.rainToggleAria(rainEnabled)}
            className="inline-flex items-center gap-2.5 sm:gap-3 px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-full border backdrop-blur-xl transition-all duration-300 cursor-pointer hover:scale-[1.02] active:scale-95 focus-visible:outline-none focus-visible:ring-2 shadow-xl"
            style={{
              backgroundColor: rainEnabled
                ? 'rgba(37, 65, 132, 0.52)'
                : 'rgba(18, 15, 14, 0.72)',
              borderColor: rainEnabled
                ? 'rgba(125, 211, 252, 0.78)'
                : 'rgba(255, 255, 255, 0.24)',
              boxShadow: rainEnabled
                ? '0 10px 28px rgba(37, 99, 235, 0.34), inset 0 1px 0 rgba(186, 230, 253, 0.28)'
                : '0 12px 28px rgba(0, 0, 0, 0.42), inset 0 1px 0 rgba(255, 255, 255, 0.1)',
              color: '#FFFFFF',
            }}
          >
            <span
              className="w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center shrink-0 transition-all duration-300"
              style={{
                backgroundColor: rainEnabled
                  ? 'rgba(96, 165, 250, 0.28)'
                  : 'rgba(148, 163, 184, 0.2)',
                color: rainEnabled ? '#FDE047' : '#BAE6FD',
              }}
            >
              {rainEnabled ? (
                <StormBoltIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              ) : (
                <RainCloudIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              )}
            </span>
            <span className="text-left leading-tight">
              <span
                className={`block text-xs sm:text-sm font-bold ${
                  uiLocale === 'hi' ? 'font-hindi' : 'font-sans'
                }`}
              >
                {rainEnabled ? t.rainOnPrimary : t.rainOffPrimary}
              </span>
              <span
                className={`block text-[9px] sm:text-[10px] ${
                  uiLocale === 'hi'
                    ? 'font-hindi tracking-[0.06em]'
                    : 'font-mono-tabular tracking-[0.15em]'
                }`}
                style={{
                  color: rainEnabled
                    ? 'rgba(186, 230, 253, 0.92)'
                    : palette.textMuted,
                }}
              >
                {rainEnabled ? t.rainOnSecondary : t.rainOffSecondary}
              </span>
            </span>
          </button>
        </div>
      </div>

      <PreferencesModal
        open={prefsOpen}
        activeTheme={theme}
        preferences={preferences}
        onChangePreferences={onChangePreferences}
        onTriggerAutoSwitchNow={() => {
          onNext(true);
          setPrefsOpen(false);
        }}
        onClose={() => setPrefsOpen(false)}
      />

      {/* Dedicated Per-Page Playlist Manager for THIS station */}
      <PlaylistManagerModal
        open={playlistsOpen}
        activeTheme={theme}
        pageConfig={pageConfig}
        hasApiKeyOnServer={hasApiKeyOnServer}
        onSaveSlot={onSavePageSlot}
        onDeleteSlot={onDeletePageSlot}
        onResetPagePlaylists={onResetPagePlaylists}
        onClose={() => setPlaylistsOpen(false)}
      />

      <InfoModal
        tab={infoTab}
        theme={theme}
        onClose={() => setInfoTab(null)}
        onOpenPlaylists={() => setPlaylistsOpen(true)}
      />
    </>
  );
}
