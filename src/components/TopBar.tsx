import type {
  MoodTag,
  ThemeConfig,
  ThemeId,
  ThemePlaylistOverride,
  UserPreferences,
} from '../types/radio';
import { getLocalizedThemeCopy, getUiStrings, type UiLocale } from '../utils/i18n';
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
      className="w-full max-w-[1320px] mx-auto px-3 sm:px-6 pb-1.5 sm:pb-2"
      style={{ paddingTop: 'max(0.65rem, env(safe-area-inset-top))' }}
    >
      <div className="flex flex-wrap items-center justify-between gap-x-1.5 gap-y-2 lg:grid lg:grid-cols-[1fr_auto_1fr] lg:gap-4">
        {/* Left: Real-time live listeners on this specific theme */}
        <div className="relative z-10 order-1 flex items-center justify-start gap-2 shrink-0">
          <div
            data-testid="live-listeners-badge"
            aria-live="polite"
            title={t.liveListenersTitle(localizedTheme.displayName, listenersAboard)}
            className="inline-flex items-center justify-center gap-1.5 sm:gap-2 h-[34px] sm:h-[36px] w-[114px] sm:w-[130px] px-2.5 rounded-full border text-[11px] sm:text-xs font-medium whitespace-nowrap backdrop-blur-md transition-colors duration-200"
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
            <span
              className={`truncate leading-[1.7] py-0.5 ${uiLocale === 'hi' ? 'font-hindi' : ''}`}
              style={{ color: palette.textMuted }}
            >
              {t.listeningLabel(listenersAboard)}
            </span>
          </div>
        </div>

        {/* Center: Change Theme + Language + Mood frosted controls */}
        <div className="contents lg:order-2 lg:flex lg:items-center lg:justify-center lg:gap-2">
          <div className="order-2 lg:order-none shrink-0">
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

          <div className="order-4 basis-full flex items-center justify-center lg:order-none lg:basis-auto">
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
            />
          </div>
        </div>

        {/* Right: Website Language Toggle (English / Hindi) */}
        <div className="relative z-10 order-3 lg:order-3 flex items-center justify-end shrink-0 lg:justify-self-end">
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
        </div>
      </div>
    </header>
  );
}
