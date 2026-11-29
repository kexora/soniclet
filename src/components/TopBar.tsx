import { Share2 } from 'lucide-react';
import type {
  MoodTag,
  ThemeConfig,
  ThemeId,
  ThemePlaylistOverride,
  UserPreferences,
} from '../types/radio';
import { getLocalizedThemeCopy, getUiStrings, type UiLocale } from '../utils/i18n';
import { AnimatedLabel } from './AnimatedLabel';
import { FrostedFilterBar } from './FrostedFilterBar';
import { FrostedThemeDropdown } from './FrostedThemeDropdown';

interface TopBarProps {
  themes: ThemeConfig[];
  activeTheme: ThemeConfig;
  listenersAboard: number;
  uiLocale: UiLocale;
  overrides: Partial<Record<ThemeId, ThemePlaylistOverride>>;
  preferences: UserPreferences;
  availableLanguages: Array<{ language: string; count: number }>;
  availableThemeMoods: Array<{ mood: MoodTag; count: number }>;
  selectedLanguage: string | 'all';
  selectedMood: MoodTag | 'all';
  totalTrackCount: number;
  onSelectTheme: (themeId: ThemeId) => void;
  onSelectLanguage: (lang: string | 'all') => void;
  onSelectMood: (mood: MoodTag | 'all') => void;
  onChangeUiLocale: (locale: UiLocale) => void;
  onShareStation?: () => void;
  onOpenInfo?: (tab: 'about' | 'faq' | 'support') => void;
}

export function TopBar({
  themes,
  activeTheme,
  listenersAboard,
  uiLocale,
  overrides,
  preferences,
  availableLanguages,
  availableThemeMoods,
  selectedLanguage,
  selectedMood,
  totalTrackCount,
  onSelectTheme,
  onSelectLanguage,
  onSelectMood,
  onChangeUiLocale,
  onShareStation,
}: TopBarProps) {
  const { palette } = activeTheme;
  const t = getUiStrings(uiLocale);
  const localizedTheme = getLocalizedThemeCopy(activeTheme, uiLocale);

  return (
    <header
      className="w-full max-w-[1320px] mx-auto px-2.5 sm:px-6 pb-0.5 sm:pb-2"
      style={{ paddingTop: 'max(0.5rem, env(safe-area-inset-top))' }}
    >
      {/*
        Compact Balanced Multi-Screen TopBar:
        - Mobile (< sm):
          Row 1: [Live Count Circle] — [Theme Dropdown (flex-1)] — [EN / हिंदी] — [Share Circle]
          Row 2: Equal 2-column balanced strip [Song Language] — [Mood]
        - Tablet (sm–lg):
          Row 1: [Live Listeners Pill] — [EN / हिंदी]
          Row 2: Centered [Theme · Language · Mood · Share]
        - Desktop (lg+):
          Single 3-zone bar [Live Listeners] — [Theme · Language · Mood · Share] — [EN / हिंदी]
      */}
      <div className="flex flex-wrap items-center justify-between gap-1.5 sm:gap-2 lg:grid lg:grid-cols-[1fr_auto_1fr] lg:gap-4">
        {/* Left: Compact count circle on mobile (< sm), full live listeners badge on sm+ */}
        <div className="relative z-10 order-1 flex items-center justify-start shrink-0">
          <div
            data-testid="live-listeners-badge"
            aria-live="polite"
            title={t.liveListenersTitle(localizedTheme.displayName, listenersAboard)}
            className="apple-glass-pill inline-flex items-center justify-center gap-1 sm:gap-2 h-[34px] min-w-[34px] sm:h-[36px] sm:w-[130px] px-2 sm:px-2.5 rounded-full border text-[11px] sm:text-xs font-medium whitespace-nowrap"
            style={{
              borderColor: 'rgba(255, 255, 255, 0.22)',
              color: palette.textPrimary,
            }}
          >
            <span className="relative flex h-1.5 w-1.5 sm:h-2 sm:w-2 shrink-0" aria-hidden="true">
              <span
                className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75"
                style={{ backgroundColor: '#22C55E' }}
              />
              <span
                className="relative inline-flex rounded-full h-1.5 w-1.5 sm:h-2 sm:w-2"
                style={{ backgroundColor: '#22C55E' }}
              />
            </span>
            <span
              className="font-mono-tabular font-bold sm:font-semibold leading-none shrink-0"
              data-testid="live-listeners-count"
            >
              {listenersAboard}
            </span>
            <span className="hidden sm:inline-flex min-w-0">
              <AnimatedLabel
                transitionKey={`listening-${uiLocale}`}
                text={t.listeningLabel(listenersAboard)}
                align="left"
                className={uiLocale === 'hi' ? 'font-hindi' : ''}
              />
            </span>
          </div>
        </div>

        {/* Right of Row 1 on Mobile (order-3), Right on Tablet (sm:order-2), Desktop Zone 3 (lg:order-3): Website Language + Mobile Share Circle */}
        <div className="relative z-10 order-3 sm:order-2 lg:order-3 flex items-center justify-end gap-1.5 shrink-0 lg:justify-self-end">
          <button
            type="button"
            data-testid="site-language-toggle"
            onClick={() => onChangeUiLocale(uiLocale === 'en' ? 'hi' : 'en')}
            aria-label={t.websiteLanguageAria}
            aria-pressed={uiLocale === 'hi'}
            className="apple-glass-pill inline-flex items-center h-[34px] sm:h-[36px] p-0.5 rounded-full border text-[10.5px] sm:text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2"
            style={{
              borderColor: 'rgba(255, 255, 255, 0.22)',
              color: palette.textPrimary,
            }}
          >
            <span
              className="inline-flex items-center justify-center h-[28px] sm:h-[30px] w-[32px] sm:w-[42px] rounded-full transition-colors duration-150 font-semibold leading-normal"
              style={{
                backgroundColor: uiLocale === 'en' ? palette.accent : 'transparent',
                color: uiLocale === 'en' ? palette.accentText : palette.textMuted,
              }}
            >
              EN
            </span>
            <span
              className="inline-flex items-center justify-center h-[28px] sm:h-[30px] w-[38px] sm:w-[48px] rounded-full transition-colors duration-150 font-hindi font-semibold leading-[1.6]"
              style={{
                backgroundColor: uiLocale === 'hi' ? palette.accent : 'transparent',
                color: uiLocale === 'hi' ? palette.accentText : palette.textMuted,
              }}
            >
              हिंदी
            </span>
          </button>

          {onShareStation && (
            <button
              type="button"
              onClick={onShareStation}
              aria-label={t.shareAria}
              title={t.shareAria}
              data-testid="mobile-share-station-button"
              className="apple-glass-pill sm:hidden inline-flex items-center justify-center h-[34px] w-[34px] rounded-full border shrink-0 cursor-pointer active:scale-95 focus-visible:outline-none focus-visible:ring-2"
              style={{
                borderColor: 'rgba(255, 255, 255, 0.22)',
                color: palette.textPrimary,
              }}
            >
              <Share2
                className="w-3.5 h-3.5 shrink-0"
                style={{ color: palette.accent }}
                aria-hidden="true"
              />
            </button>
          )}
        </div>

        {/*
          On Mobile (< sm): `contents` places Theme Dropdown in Row 1 (order-2, flex-1)
          and FilterBar (Language + Mood) in Row 2 (order-4, basis-full, 2-col grid).
          On sm+: becomes a unified centered flex row.
        */}
        <div className="contents sm:flex sm:order-3 sm:basis-full sm:items-center sm:justify-center sm:gap-2 lg:order-2 lg:basis-auto">
          <div className="relative z-30 order-2 flex-1 min-w-0 sm:order-none sm:flex-none sm:shrink-0">
            <FrostedThemeDropdown
              themes={themes}
              selectedTheme={activeTheme}
              activePalette={palette}
              onSelect={onSelectTheme}
              variant="topbar"
              uiLocale={uiLocale}
              ariaLabel={t.selectRadioTheme}
            />
          </div>

          <div className="relative z-20 order-4 basis-full grid grid-cols-2 gap-1.5 sm:order-none sm:basis-auto sm:flex sm:items-center sm:gap-2">
            <FrostedFilterBar
              activeTheme={activeTheme}
              allThemes={themes}
              overrides={overrides}
              preferences={preferences}
              availableLanguages={availableLanguages}
              availableThemeMoods={availableThemeMoods}
              selectedLanguage={selectedLanguage}
              selectedMood={selectedMood}
              totalTrackCount={totalTrackCount}
              onSelectLanguage={onSelectLanguage}
              onSelectMood={onSelectMood}
              onShareStation={onShareStation}
              uiLocale={uiLocale}
              inTopBar
              hideMobileShare
            />
          </div>
        </div>
      </div>
    </header>
  );
}
