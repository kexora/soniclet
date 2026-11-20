import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Check, ChevronDown } from 'lucide-react';
import { MOOD_LABELS } from '../data/themes';
import type {
  MoodTag,
  ThemeConfig,
  ThemeId,
  ThemePlaylistOverride,
  UserPreferences,
} from '../types/radio';
import { acquireScrollLock } from '../utils/scrollLock';
import {
  getLocalizedMood,
  getLocalizedThemeCopy,
  getUiStrings,
  localizeLanguageName,
  type UiLocale,
} from '../utils/i18n';
import { findBestThemeForMood } from '../utils/themeEngine';
import { ThemeIcon } from './ThemeIcon';

interface FrostedFilterBarProps {
  activeTheme: ThemeConfig;
  allThemes: ThemeConfig[];
  overrides: Partial<Record<ThemeId, ThemePlaylistOverride>>;
  preferences: UserPreferences;
  availableLanguages: Array<{ language: string; count: number }>;
  availableThemeMoods: Array<{ mood: MoodTag; count: number }>;
  selectedLanguage: string | 'all';
  selectedMood: MoodTag | 'all';
  totalTrackCount: number;
  uiLocale?: UiLocale;
  inTopBar?: boolean;
  onSelectLanguage: (lang: string | 'all') => void;
  onSelectMood: (mood: MoodTag | 'all') => void;
}

function LanguageVectorIcon({ className = 'w-3.5 h-3.5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.75" />
      <ellipse cx="12" cy="12" rx="3.8" ry="8.5" stroke="currentColor" strokeWidth="1.5" />
      <path d="M4 9.5H20M4 14.5H20" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function MoodVectorIcon({ className = 'w-3.5 h-3.5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M4 13.5C6.5 8 9.5 8 12 13.5C14.5 19 17.5 19 20 13.5"
        stroke="currentColor"
        strokeWidth="1.85"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="8" cy="6.5" r="1.4" fill="currentColor" />
      <circle cx="16.5" cy="7.5" r="1.4" fill="currentColor" />
    </svg>
  );
}

export function FrostedFilterBar({
  activeTheme,
  allThemes,
  overrides,
  preferences,
  availableLanguages,
  availableThemeMoods,
  selectedLanguage,
  selectedMood,
  totalTrackCount,
  uiLocale = 'en',
  inTopBar = false,
  onSelectLanguage,
  onSelectMood,
}: FrostedFilterBarProps) {
  const [openMenu, setOpenMenu] = useState<'language' | 'mood' | null>(null);
  const barRef = useRef<HTMLDivElement | null>(null);
  const { palette } = activeTheme;
  const t = getUiStrings(uiLocale);
  const activeThemeCopy = getLocalizedThemeCopy(activeTheme, uiLocale);

  const hasMultipleLanguages = availableLanguages.length > 1;
  const singleLanguageLabel = availableLanguages[0]?.language ?? 'Hindi';
  const localizedSingleLang = localizeLanguageName(singleLanguageLabel, uiLocale);

  useEffect(() => {
    if (!openMenu) return;
    const releaseScroll = acquireScrollLock();

    function handleOutside(e: PointerEvent) {
      if (barRef.current && !barRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setOpenMenu(null);
      }
    }

    document.addEventListener('pointerdown', handleOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      releaseScroll();
      document.removeEventListener('pointerdown', handleOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [openMenu]);

  // Close language popover automatically if theme changes to a single-language station
  useEffect(() => {
    if (openMenu === 'language' && !hasMultipleLanguages) {
      setOpenMenu(null);
    }
  }, [openMenu, hasMultipleLanguages]);

  const themeMoodSet = new Set(availableThemeMoods.map((item) => item.mood));
  const otherMoods = (Object.keys(MOOD_LABELS) as MoodTag[]).filter((m) => !themeMoodSet.has(m));

  return (
    <div
      ref={barRef}
      className={`relative flex flex-nowrap items-center justify-center gap-1.5 sm:gap-2 w-full sm:w-auto max-w-full ${inTopBar ? '' : 'mt-4'}`}
    >
      {openMenu && (
        <div
          className="fixed inset-0 z-40 touch-none bg-black/45 sm:bg-transparent backdrop-blur-[2px] sm:backdrop-blur-none"
          aria-hidden="true"
          onClick={() => setOpenMenu(null)}
        />
      )}

      {/* Language Selector — options appear dynamically only when selected theme has >1 language */}
      <div className="relative min-w-0 shrink">
        {hasMultipleLanguages ? (
          <button
            type="button"
            onClick={() => setOpenMenu((prev) => (prev === 'language' ? null : 'language'))}
            aria-expanded={openMenu === 'language'}
            aria-haspopup="listbox"
            aria-label={t.filterByLanguageAria}
            data-testid="language-filter-button"
            className={`relative ${openMenu === 'language' ? 'z-50' : 'z-10'} max-w-full inline-flex items-center gap-1 sm:gap-2 px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-full border text-[11px] sm:text-sm font-medium transition-all duration-150 whitespace-nowrap cursor-pointer backdrop-blur-xl focus-visible:outline-none focus-visible:ring-2 ${uiLocale === 'hi' ? 'font-hindi' : ''}`}
            style={{
              backgroundColor:
                openMenu === 'language' || selectedLanguage !== 'all'
                  ? 'rgba(255, 255, 255, 0.1)'
                  : 'rgba(255, 255, 255, 0.05)',
              borderColor:
                openMenu === 'language' || selectedLanguage !== 'all'
                  ? palette.accent
                  : 'rgba(255, 255, 255, 0.16)',
              boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.08)',
              color: palette.textPrimary,
            }}
          >
            <span
              className="w-4 h-4 sm:w-5 sm:h-5 rounded-full flex items-center justify-center shrink-0"
              style={{ backgroundColor: `${palette.accent}24`, color: palette.accent }}
            >
              <LanguageVectorIcon className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
            </span>
            <span className="truncate">
              {selectedLanguage === 'all'
                ? `${t.languagePrefix}: ${t.all} (${availableLanguages.length})`
                : `${t.languagePrefix}: ${localizeLanguageName(selectedLanguage, uiLocale)}`}
            </span>
            <ChevronDown
              className={`w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0 transition-transform duration-200 ${
                openMenu === 'language' ? 'rotate-180' : ''
              }`}
              style={{ color: palette.textMuted }}
              aria-hidden="true"
            />
          </button>
        ) : (
          <button
            type="button"
            disabled
            aria-disabled="true"
            data-testid="language-filter-button"
            title={t.onlyTooltip(activeThemeCopy.displayName, localizedSingleLang)}
            className={`max-w-full inline-flex items-center gap-1 sm:gap-2 px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-full border text-[11px] sm:text-sm font-medium whitespace-nowrap opacity-75 cursor-default backdrop-blur-xl ${uiLocale === 'hi' ? 'font-hindi' : ''}`}
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.04)',
              borderColor: 'rgba(255, 255, 255, 0.12)',
              color: palette.textMuted,
            }}
          >
            <LanguageVectorIcon className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
            <span className="truncate">{t.onlyLabel(localizedSingleLang)}</span>
          </button>
        )}

        <AnimatePresence>
          {openMenu === 'language' && hasMultipleLanguages && (
            <motion.div
              role="listbox"
              aria-label={t.languagesIn(activeThemeCopy.displayName)}
              initial={{ opacity: 0, y: -8, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.97 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="fixed inset-x-3 top-[108px] mx-auto w-auto max-w-[380px] max-h-[min(58dvh,340px)] sm:absolute sm:inset-x-auto sm:top-auto sm:left-1/2 sm:-translate-x-1/2 sm:mt-2 sm:w-64 sm:max-w-[calc(100vw-2rem)] sm:max-h-[min(60vh,340px)] z-50 p-1.5 rounded-2xl border backdrop-blur-2xl backdrop-saturate-150 overflow-y-auto overscroll-contain touch-pan-y no-scrollbar"
              style={{
                backgroundColor: 'rgba(18, 15, 14, 0.86)',
                borderColor: 'rgba(255, 255, 255, 0.18)',
                boxShadow:
                  '0 24px 64px rgba(0, 0, 0, 0.72), 0 4px 16px rgba(0, 0, 0, 0.38), inset 0 1px 0 rgba(255, 255, 255, 0.18)',
              }}
            >
              <div className={`px-3 sm:px-2.5 py-1.5 text-[11px] font-medium ${uiLocale === 'hi' ? 'font-hindi' : ''}`} style={{ color: 'rgba(226, 232, 240, 0.6)' }}>
                {t.languagesIn(activeThemeCopy.displayName)}
              </div>
              <div className="space-y-0.5">
                <button
                  type="button"
                  role="option"
                  aria-selected={selectedLanguage === 'all'}
                  onClick={() => {
                    onSelectLanguage('all');
                    setOpenMenu(null);
                  }}
                  className="w-full min-h-[44px] sm:min-h-0 flex items-center justify-between gap-2 px-3 sm:px-2.5 py-2.5 sm:py-2 rounded-xl text-left text-xs transition-colors cursor-pointer"
                  style={{
                    backgroundColor: selectedLanguage === 'all' ? 'rgba(255, 255, 255, 0.12)' : 'transparent',
                    color: '#FFFFFF',
                  }}
                >
                  <span className={`font-semibold ${uiLocale === 'hi' ? 'font-hindi' : ''}`}>{t.allLanguages}</span>
                  <span className="flex items-center gap-2">
                    <span className="font-mono-tabular text-[11px]" style={{ color: 'rgba(226, 232, 240, 0.6)' }}>
                      {t.tracksCount(totalTrackCount)}
                    </span>
                    {selectedLanguage === 'all' && (
                      <span
                        className="w-4 h-4 rounded-full flex items-center justify-center"
                        style={{ backgroundColor: palette.accent, color: palette.accentText }}
                      >
                        <Check className="w-2.5 h-2.5 stroke-[3]" aria-hidden="true" />
                      </span>
                    )}
                  </span>
                </button>

                {availableLanguages.map(({ language, count }) => {
                  const active = selectedLanguage.toLowerCase() === language.toLowerCase();
                  return (
                    <button
                      key={language}
                      type="button"
                      role="option"
                      aria-selected={active}
                      onClick={() => {
                        onSelectLanguage(language);
                        setOpenMenu(null);
                      }}
                      className="w-full min-h-[44px] sm:min-h-0 flex items-center justify-between gap-2 px-3 sm:px-2.5 py-2.5 sm:py-2 rounded-xl text-left text-xs transition-colors cursor-pointer hover:bg-white/8"
                      style={{
                        backgroundColor: active ? 'rgba(255, 255, 255, 0.12)' : 'transparent',
                        color: active ? '#FFFFFF' : 'rgba(248, 250, 252, 0.9)',
                      }}
                    >
                      <span className={`font-medium ${uiLocale === 'hi' ? 'font-hindi' : ''}`}>
                        {localizeLanguageName(language, uiLocale)}
                      </span>
                      <span className="flex items-center gap-2">
                        <span className="font-mono-tabular text-[11px]" style={{ color: 'rgba(226, 232, 240, 0.6)' }}>
                          {t.songsCount(count)}
                        </span>
                        {active && (
                          <span
                            className="w-4 h-4 rounded-full flex items-center justify-center"
                            style={{ backgroundColor: palette.accent, color: palette.accentText }}
                          >
                            <Check className="w-2.5 h-2.5 stroke-[3]" aria-hidden="true" />
                          </span>
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Dynamic Mood Dropdown — filters active theme songs AND switches station if mood belongs to another vibe */}
      <div className="relative min-w-0 shrink">
        <button
          type="button"
          onClick={() => setOpenMenu((prev) => (prev === 'mood' ? null : 'mood'))}
          aria-expanded={openMenu === 'mood'}
          aria-haspopup="listbox"
          aria-label={t.selectMoodAria}
          data-testid="mood-filter-button"
          className={`relative ${openMenu === 'mood' ? 'z-50' : 'z-10'} max-w-full inline-flex items-center gap-1 sm:gap-2 px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-full border text-[11px] sm:text-sm font-medium transition-all duration-150 whitespace-nowrap cursor-pointer backdrop-blur-xl focus-visible:outline-none focus-visible:ring-2 ${uiLocale === 'hi' ? 'font-hindi' : ''}`}
          style={{
            backgroundColor:
              openMenu === 'mood' || selectedMood !== 'all'
                ? 'rgba(255, 255, 255, 0.1)'
                : 'rgba(255, 255, 255, 0.05)',
            borderColor:
              openMenu === 'mood' || selectedMood !== 'all'
                ? palette.accent
                : 'rgba(255, 255, 255, 0.16)',
            boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.08)',
            color: palette.textPrimary,
          }}
        >
          <span
            className="w-4 h-4 sm:w-5 sm:h-5 rounded-full flex items-center justify-center shrink-0"
            style={{ backgroundColor: `${palette.accent}24`, color: palette.accent }}
          >
            <MoodVectorIcon className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
          </span>
          <span className="truncate">
            {selectedMood === 'all'
              ? `${t.moodPrefix}: ${t.allVibes}`
              : `${t.moodPrefix}: ${getLocalizedMood(selectedMood, uiLocale).label}`}
          </span>
          <ChevronDown
            className={`w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0 transition-transform duration-200 ${
              openMenu === 'mood' ? 'rotate-180' : ''
            }`}
            style={{ color: palette.textMuted }}
            aria-hidden="true"
          />
        </button>

        <AnimatePresence>
          {openMenu === 'mood' && (
            <motion.div
              role="listbox"
              aria-label={t.moodSelectorAria}
              initial={{ opacity: 0, y: -8, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.97 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className={`fixed inset-x-3 top-[108px] mx-auto w-auto max-w-[380px] max-h-[min(60dvh,400px)] sm:absolute sm:inset-x-auto sm:top-auto sm:left-1/2 sm:right-auto sm:-translate-x-1/2 sm:mt-2.5 sm:w-76 sm:max-w-[calc(100vw-2rem)] z-50 p-1.5 rounded-2xl border backdrop-blur-2xl backdrop-saturate-150 ${
                inTopBar ? 'sm:max-h-[min(70vh,440px)]' : 'sm:max-h-[min(38vh,320px)]'
              } overflow-y-auto overscroll-contain touch-pan-y no-scrollbar`}
              style={{
                backgroundColor: 'rgba(18, 15, 14, 0.86)',
                borderColor: 'rgba(255, 255, 255, 0.18)',
                boxShadow:
                  '0 24px 64px rgba(0, 0, 0, 0.72), 0 4px 16px rgba(0, 0, 0, 0.38), inset 0 1px 0 rgba(255, 255, 255, 0.18)',
              }}
            >
              <div className="space-y-0.5">
                <button
                  type="button"
                  role="option"
                  aria-selected={selectedMood === 'all'}
                  onClick={() => {
                    onSelectMood('all');
                    setOpenMenu(null);
                  }}
                  className="w-full min-h-[44px] sm:min-h-0 flex items-center justify-between gap-2 px-3 sm:px-2.5 py-2.5 sm:py-2 rounded-xl text-left text-xs transition-colors cursor-pointer"
                  style={{
                    backgroundColor: selectedMood === 'all' ? 'rgba(255, 255, 255, 0.12)' : 'transparent',
                    color: '#FFFFFF',
                  }}
                >
                  <div>
                    <div className={`font-semibold ${uiLocale === 'hi' ? 'font-hindi' : ''}`}>{t.allVibes}</div>
                    <div className={`text-[11px] ${uiLocale === 'hi' ? 'font-hindi' : ''}`} style={{ color: 'rgba(226, 232, 240, 0.56)' }}>
                      {t.playCompletePlaylist(activeThemeCopy.displayName)}
                    </div>
                  </div>
                  {selectedMood === 'all' && (
                    <span
                      className="w-4 h-4 rounded-full flex items-center justify-center shrink-0"
                      style={{ backgroundColor: palette.accent, color: palette.accentText }}
                    >
                      <Check className="w-2.5 h-2.5 stroke-[3]" aria-hidden="true" />
                    </span>
                  )}
                </button>

                <div
                  className={`px-2.5 pt-2 pb-1 text-[11px] font-medium ${uiLocale === 'hi' ? 'font-hindi' : ''}`}
                  style={{ color: 'rgba(226, 232, 240, 0.55)' }}
                >
                  {t.inTheme(activeThemeCopy.displayName)}
                </div>

                {availableThemeMoods.map(({ mood, count }) => {
                  const active = selectedMood === mood;
                  const moodCopy = getLocalizedMood(mood, uiLocale);
                  return (
                    <button
                      key={mood}
                      type="button"
                      role="option"
                      aria-selected={active}
                      onClick={() => {
                        onSelectMood(mood);
                        setOpenMenu(null);
                      }}
                      className="w-full min-h-[44px] sm:min-h-0 flex items-center justify-between gap-2 px-3 sm:px-2.5 py-2.5 sm:py-2 rounded-xl text-left text-xs transition-colors cursor-pointer hover:bg-white/8"
                      style={{
                        backgroundColor: active ? 'rgba(255, 255, 255, 0.12)' : 'transparent',
                        color: active ? '#FFFFFF' : 'rgba(248, 250, 252, 0.9)',
                      }}
                    >
                      <div className="min-w-0">
                        <div className={`font-medium truncate ${uiLocale === 'hi' ? 'font-hindi' : ''}`}>{moodCopy.label}</div>
                        <div className={`text-[11px] truncate ${uiLocale === 'hi' ? 'font-hindi' : ''}`} style={{ color: 'rgba(226, 232, 240, 0.54)' }}>
                          {moodCopy.subtitle}
                        </div>
                      </div>
                      <span className="flex items-center gap-2 shrink-0">
                        <span className="font-mono-tabular text-[11px]" style={{ color: 'rgba(226, 232, 240, 0.6)' }}>
                          {count}
                        </span>
                        {active && (
                          <span
                            className="w-4 h-4 rounded-full flex items-center justify-center"
                            style={{ backgroundColor: palette.accent, color: palette.accentText }}
                          >
                            <Check className="w-2.5 h-2.5 stroke-[3]" aria-hidden="true" />
                          </span>
                        )}
                      </span>
                    </button>
                  );
                })}

                {otherMoods.length > 0 && (
                  <>
                    <div
                      className={`px-2.5 pt-2.5 pb-1 text-[11px] font-medium ${uiLocale === 'hi' ? 'font-hindi' : ''}`}
                      style={{ color: 'rgba(226, 232, 240, 0.55)' }}
                    >
                      {t.switchStationByMood}
                    </div>
                    {otherMoods.map((mood) => {
                      const targetId = findBestThemeForMood(
                        allThemes,
                        overrides,
                        preferences,
                        activeTheme.id,
                        mood,
                      );
                      const targetTheme = allThemes.find((tItem) => tItem.id === targetId) ?? activeTheme;
                      const targetThemeCopy = getLocalizedThemeCopy(targetTheme, uiLocale);
                      const moodCopy = getLocalizedMood(mood, uiLocale);
                      return (
                        <button
                          key={mood}
                          type="button"
                          role="option"
                          aria-selected={false}
                          onClick={() => {
                            onSelectMood(mood);
                            setOpenMenu(null);
                          }}
                          className="w-full min-h-[44px] sm:min-h-0 flex items-center justify-between gap-2 px-3 sm:px-2.5 py-2.5 sm:py-2 rounded-xl text-left text-xs transition-colors cursor-pointer hover:bg-white/8"
                          style={{ color: 'rgba(248, 250, 252, 0.88)' }}
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            <span
                              className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0"
                              style={{
                                backgroundColor: `${targetTheme.palette.accent}1F`,
                                color: targetTheme.palette.accent,
                              }}
                            >
                              <ThemeIcon themeId={targetTheme.id} className="w-3.5 h-3.5" />
                            </span>
                            <span className="min-w-0">
                              <span className={`block font-medium truncate ${uiLocale === 'hi' ? 'font-hindi' : ''}`}>
                                {moodCopy.label}
                              </span>
                              <span
                                className={`flex items-center gap-1 text-[11px] truncate ${uiLocale === 'hi' ? 'font-hindi' : ''}`}
                                style={{ color: 'rgba(226, 232, 240, 0.56)' }}
                              >
                                <span>{targetThemeCopy.displayName}</span>
                              </span>
                            </span>
                          </span>
                          <ArrowRight
                            className="w-3.5 h-3.5 shrink-0"
                            style={{ color: targetTheme.palette.accent }}
                            aria-hidden="true"
                          />
                        </button>
                      );
                    })}
                  </>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
