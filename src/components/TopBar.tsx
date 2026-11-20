import { Heart } from 'lucide-react';
import type {
  MoodTag,
  ThemeConfig,
  ThemeId,
  ThemePlaylistOverride,
  UserPreferences,
} from '../types/radio';
import { FrostedFilterBar } from './FrostedFilterBar';
import { FrostedThemeDropdown } from './FrostedThemeDropdown';

interface TopBarProps {
  themes: ThemeConfig[];
  activeTheme: ThemeConfig;
  listenersAboard: number;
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
  onOpenInfo: (tab: 'about' | 'faq' | 'support') => void;
}

export function TopBar({
  themes,
  activeTheme,
  listenersAboard,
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
  onOpenInfo,
}: TopBarProps) {
  const { palette } = activeTheme;

  return (
    <header className="w-full max-w-[1320px] mx-auto px-3 sm:px-6 pt-3 sm:pt-4 pb-2">
      <div className="flex flex-wrap items-center justify-between gap-x-1.5 gap-y-2.5 lg:grid lg:grid-cols-[1fr_auto_1fr] lg:gap-4">
        {/* Left: Live aboard indicator */}
        <div className="order-1 flex items-center justify-start gap-2 shrink-0">
          <div
            className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 rounded-full border text-[11px] sm:text-xs font-medium whitespace-nowrap backdrop-blur-md"
            style={{
              backgroundColor: palette.surface,
              borderColor: palette.border,
              color: palette.textPrimary,
            }}
          >
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{ backgroundColor: '#22C55E' }}
              aria-hidden="true"
            />
            <span className="font-mono-tabular font-semibold">{listenersAboard}</span>
            <span style={{ color: palette.textMuted }}>aboard</span>
          </div>
        </div>

        {/* Center: Change Theme + Language + Mood frosted controls (single row on lg+, Language & Mood wrap neatly to row 2 on mobile) */}
        <div className="contents lg:order-2 lg:flex lg:items-center lg:justify-center lg:gap-2">
          <div className="order-2 lg:order-none min-w-0">
            <FrostedThemeDropdown
              themes={themes}
              selectedTheme={activeTheme}
              activePalette={palette}
              onSelect={onSelectTheme}
              variant="topbar"
              ariaLabel="Select radio theme"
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
              inTopBar
            />
          </div>
        </div>

        {/* Right spacer to keep center controls balanced on desktop */}
        <div className="hidden lg:block lg:order-3" aria-hidden="true" />
      </div>
    </header>
  );
}
