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
      className="w-full max-w-[1320px] mx-auto px-3 sm:px-6 pb-1 sm:pb-2"
      style={{ paddingTop: 'max(0.6rem, env(safe-area-inset-top))' }}
    >
      {/*
        Bespoke multi-screen TopBar:
        - Mobile (< lg): Clean 2-row architecture
          Row 1: [Live listeners] on left | [EN / हिंदी] + compact [Share] on right (zero orphan row)
          Row 2: Equal 3-column pill strip [Theme] [Language] [Mood] on small phones (< sm), centered row on tablets (sm–lg)
        - Desktop (lg+): Single unified 3-zone bar [Live listeners] — [Theme · Language · Mood · Share] — [EN / हिंदी]
      */}
      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-2 lg:grid lg:grid-cols-[1fr_auto_1fr] lg:gap-4">
        {/* Left: Real-time live listeners on this specific theme */}
        <div className="relative z-10 order-1 flex items-center justify-start shrink-0">
          <div
            data-testid="live-listeners-badge"
            aria-live="polite"
            title={t.liveListenersTitle(localizedTheme.displayName, listenersAboard)}
            className="inline-flex items-center justify-center gap-1.5 sm:gap-2 h-[34px] sm:h-[36px] w-[112px] sm:w-[130px] px-2.5 rounded-full border text-[11px] sm:text-xs font-medium whitespace-nowrap backdrop-blur-md transition-colors duration-200"
            style={{
              backgroundColor: palette.surface,
              borderColor: palette.border,
              color: palette.textPrimary,
            }}
          >
            <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
              <span
                className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-70"
                style={{ backgroundColor: '#22C55E' }}
              />
              <span
                className="relative inline-flex rounded-full h-2 w-2"
                style={{ backgroundColor: '#22C55E' }}
              />
            </span>
            <span
              className="font-mono-tabular font-semibold leading-normal shrink-0"
              data-testid="live-listeners-count"
            >
              {listenersAboard}
            </span>
            <AnimatedLabel
              transitionKey={`listening-${uiLocale}`}
              text={t.listeningLabel(listenersAboard)}
              align="left"
              className={uiLocale === 'hi' ? 'font-hindi' : ''}
            />
          </div>
        </div>

        {/* Right on Mobile Row 1 (order-2) & Desktop Zone 3 (lg:order-3): Website Language Toggle + Mobile Share */}
        <div className="relative z-10 order-2 lg:order-3 flex items-center justify-end gap-1.5 shrink-0 lg:justify-self-end">
          <button
            type="button"
            data-testid="site-language-toggle"
            onClick={() => onChangeUiLocale(uiLocale === 'en' ? 'hi' : 'en')}
            aria-label={t.websiteLanguageAria}
            aria-pressed={uiLocale === 'hi'}
            className="inline-flex items-center h-[34px] sm:h-[36px] p-0.5 rounded-full border text-[11px] sm:text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer backdrop-blur-xl transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2"
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.05)',
              borderColor: 'rgba(255, 255, 255, 0.16)',
              boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.08)',
              color: palette.textPrimary,
            }}
          >
            <span
              className="inline-flex items-center justify-center h-[28px] sm:h-[30px] w-[36px] sm:w-[42px] rounded-full transition-colors duration-150 font-semibold leading-normal"
              style={{
                backgroundColor: uiLocale === 'en' ? palette.accent : 'transparent',
                color: uiLocale === 'en' ? palette.accentText : palette.textMuted,
              }}
            >
              EN
            </span>
            <span
              className="inline-flex items-center justify-center h-[28px] sm:h-[30px] w-[42px] sm:w-[48px] rounded-full transition-colors duration-150 font-hindi font-semibold leading-[1.6]"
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
              className="sm:hidden inline-flex items-center justify-center h-[34px] w-[34px] rounded-full border transition-colors duration-150 shrink-0 cursor-pointer backdrop-blur-xl hover:bg-white/10 active:scale-95 focus-visible:outline-none focus-visible:ring-2"
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.05)',
                borderColor: 'rgba(255, 255, 255, 0.15)',
                boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.08)',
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

        {/* Center: Row 2 on Mobile (balanced 3-column grid), Center Zone on Desktop */}
        <div className="order-3 basis-full grid grid-cols-3 gap-1.5 sm:flex sm:items-center sm:justify-center sm:gap-2 lg:order-2 lg:basis-auto">
          <div className="min-w-0 sm:shrink-0">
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
    </header>
  );
}
