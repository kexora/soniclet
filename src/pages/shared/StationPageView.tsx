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
  hasApiKeyOnServer: boolean;
  onSelectTheme: (themeId: ThemeId) => void;
  onSelectLanguage: (lang: string | 'all') => void;
  onSelectMood: (mood: MoodTag | 'all') => void;
  onChangeUiLocale: (locale: UiLocale) => void;
  onSfxClick: () => void;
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

export function StationPageView({
  theme,
  uiLocale,
  pageConfig,
  preferences,
  sfxPulse,
  hasApiKeyOnServer,
  onSfxClick,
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

  return (
    <>
      <div className="w-full max-w-[780px] mx-auto text-center">
        <h1
          className={`tracking-tight leading-[1.06] select-none ${
            uiLocale === 'hi'
              ? 'font-hindi font-black'
              : 'font-display font-extrabold uppercase'
          }`}
          style={{
            fontSize:
              uiLocale === 'hi'
                ? 'clamp(3rem, 8vw, 5.75rem)'
                : 'clamp(2.5rem, 7vw, 5.15rem)',
            color: '#FFFFFF',
            textShadow: `0 4px 0 ${palette.heroShadow}, 0 14px 36px rgba(0,0,0,0.75)`,
            textWrap: 'balance',
          }}
          data-testid="hero-title"
        >
          {localizedTheme.heroTitle}
        </h1>

        <div className="mt-6 sm:mt-7 flex flex-col items-center gap-3">
          <button
            type="button"
            onClick={onSfxClick}
            data-testid="hero-sfx-button"
            className={`inline-flex items-center gap-3 px-5 py-2.5 rounded-full border backdrop-blur-xl transition-all duration-300 cursor-pointer focus-visible:outline-none focus-visible:ring-2 shadow-xl ${
              sfxPulse ? 'scale-95' : 'hover:scale-[1.02]'
            }`}
            style={{
              backgroundColor: 'rgba(18, 15, 14, 0.7)',
              borderColor: palette.accent,
              color: palette.textPrimary,
            }}
            aria-label={t.playSfxAria(localizedTheme.sfxPrimaryLabel)}
          >
            <span
              className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-colors duration-300"
              style={{ backgroundColor: palette.accent, color: palette.accentText }}
            >
              <Volume2 className="w-4 h-4" aria-hidden="true" />
            </span>
            <span className="text-left leading-tight">
              <span
                className={`block text-sm font-bold ${
                  uiLocale === 'hi' ? 'font-hindi' : 'font-sans'
                }`}
              >
                {localizedTheme.sfxPrimaryLabel}
              </span>
              <span
                className={`block text-[10px] ${
                  uiLocale === 'hi'
                    ? 'font-hindi tracking-[0.06em]'
                    : 'font-mono-tabular tracking-[0.16em]'
                }`}
                style={{ color: palette.textMuted }}
              >
                {localizedTheme.sfxSecondaryLabel}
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
