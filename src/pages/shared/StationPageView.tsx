import { useState } from 'react';
import { Volume2 } from 'lucide-react';
import { InfoModal } from '../../components/InfoModal';
import { PlayerDock } from '../../components/PlayerDock';
import { PlaylistManagerModal } from '../../components/PlaylistManagerModal';
import { PreferencesModal } from '../../components/PreferencesModal';
import { ThemeArtwork } from '../../components/ThemeArtwork';
import { TopBar } from '../../components/TopBar';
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
  allThemes,
  listenersAboard,
  uiLocale,
  pageConfig,
  allOverrides,
  preferences,
  rawTrackCount,
  tracks,
  currentTrackIndex,
  availableLanguages,
  availableThemeMoods,
  effectiveLanguage,
  effectiveMood,
  playlistSourceLabel,
  isPlaying,
  currentSec,
  durationSec,
  volume,
  autoSwitchBanner,
  sfxPulse,
  hasApiKeyOnServer,
  onSelectTheme,
  onSelectLanguage,
  onSelectMood,
  onChangeUiLocale,
  onSfxClick,
  onTogglePlay,
  onPrev,
  onNext,
  onSelectTrack,
  onSeek,
  onVolumeChange,
  onToggleShuffle,
  onFeedback,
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
    <div
      className="min-h-screen flex flex-col relative transition-colors duration-300"
      style={{
        backgroundColor: palette.bg,
        color: palette.textPrimary,
      }}
      data-station-page={theme.slug}
    >
      {/* Full-bleed Responsive Artwork Backdrop */}
      <ThemeArtwork
        themeId={theme.id}
        isPlaying={isPlaying}
        accent={palette.accent}
        variant="background"
      />

      {/* Top Navigation */}
      <div className="relative z-20">
        <TopBar
          themes={allThemes}
          activeTheme={theme}
          listenersAboard={listenersAboard}
          uiLocale={uiLocale}
          overrides={allOverrides}
          preferences={preferences}
          availableLanguages={availableLanguages}
          availableThemeMoods={availableThemeMoods}
          selectedLanguage={effectiveLanguage}
          selectedMood={effectiveMood}
          totalTrackCount={rawTrackCount}
          onSelectTheme={onSelectTheme}
          onSelectLanguage={onSelectLanguage}
          onSelectMood={onSelectMood}
          onChangeUiLocale={onChangeUiLocale}
          onOpenInfo={setInfoTab}
        />
      </div>

      {/* Main Centered Hero Stage overlaid on full-bleed background */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 py-6 sm:py-10">
        <div className="w-full max-w-[780px] mx-auto text-center">
          <p
            data-testid="hero-top-kicker"
            className={`text-[11px] sm:text-xs uppercase ${
              uiLocale === 'hi'
                ? 'font-hindi tracking-[0.12em] font-semibold'
                : 'font-mono-tabular tracking-[0.22em]'
            }`}
            style={{
              color: palette.textPrimary,
              opacity: 0.9,
              textShadow: '0 2px 10px rgba(0,0,0,0.9)',
            }}
          >
            {localizedTheme.topKicker}
          </p>

          <h1
            className={`mt-2 sm:mt-3 tracking-tight leading-[1.06] select-none ${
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

          <div className="mt-2.5 sm:mt-3 flex items-center justify-center gap-3 sm:gap-4">
            <span
              className="h-px w-10 sm:w-16 shadow"
              style={{ backgroundColor: 'rgba(255,255,255,0.42)' }}
              aria-hidden="true"
            />
            <span
              data-testid="hero-sub-kicker"
              className={`text-[11px] sm:text-xs uppercase ${
                uiLocale === 'hi'
                  ? 'font-hindi tracking-[0.12em] font-semibold'
                  : 'font-mono-tabular tracking-[0.24em]'
              }`}
              style={{
                color: palette.textPrimary,
                opacity: 0.92,
                textShadow: '0 2px 10px rgba(0,0,0,0.9)',
              }}
            >
              {localizedTheme.subKicker}
            </span>
            <span
              className="h-px w-10 sm:w-16 shadow"
              style={{ backgroundColor: 'rgba(255,255,255,0.42)' }}
              aria-hidden="true"
            />
          </div>

          <div className="mt-7 sm:mt-8 flex flex-col items-center gap-3">
            <button
              type="button"
              onClick={onSfxClick}
              data-testid="hero-sfx-button"
              className={`inline-flex items-center gap-3 px-5 py-2.5 rounded-full border backdrop-blur-xl transition-transform duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 shadow-xl ${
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
                className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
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

        <PlayerDock
          theme={theme}
          tracks={tracks}
          currentIndex={currentTrackIndex}
          isPlaying={isPlaying}
          currentSec={currentSec}
          durationSec={durationSec}
          volume={volume}
          shuffleEnabled={preferences.shuffleEnabled}
          playlistSourceLabel={playlistSourceLabel}
          autoSwitchBanner={autoSwitchBanner}
          uiLocale={uiLocale}
          onTogglePlay={onTogglePlay}
          onPrev={onPrev}
          onNext={() => onNext(false)}
          onSelectTrack={onSelectTrack}
          onSeek={onSeek}
          onVolumeChange={onVolumeChange}
          onToggleShuffle={onToggleShuffle}
          onFeedback={onFeedback}
          onOpenPlaylists={() => setPlaylistsOpen(true)}
        />
      </main>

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
    </div>
  );
}
