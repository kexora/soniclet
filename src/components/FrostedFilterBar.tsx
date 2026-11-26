import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, ChevronDown, Share2 } from 'lucide-react';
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
import { AnimatedLabel } from './AnimatedLabel';

interface FrostedFilterBarProps {
  activeTheme: ThemeConfig;
  allThemes?: ThemeConfig[];
  overrides?: Partial<Record<ThemeId, ThemePlaylistOverride>>;
  preferences?: UserPreferences;
  availableLanguages: Array<{ language: string; count: number }>;
  availableThemeMoods: Array<{ mood: MoodTag; count: number }>;
  selectedLanguage: string | 'all';
  selectedMood: MoodTag | 'all';
  totalTrackCount: number;
  uiLocale?: UiLocale;
  inTopBar?: boolean;
  /** When true, hides the share button inside the filter bar (because TopBar renders Share in Row 1 on mobile) */
  hideMobileShare?: boolean;
  onSelectLanguage: (lang: string | 'all') => void;
  onSelectMood: (mood: MoodTag | 'all') => void;
  onShareStation?: () => void;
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
  availableLanguages,
  availableThemeMoods,
  selectedLanguage,
  selectedMood,
  totalTrackCount,
  uiLocale = 'en',
  inTopBar = false,
  hideMobileShare = false,
  onSelectLanguage,
  onSelectMood,
  onShareStation,
}: FrostedFilterBarProps) {
  const [openMenu, setOpenMenu] = useState<'language' | 'mood' | null>(null);
  const barRef = useRef<HTMLDivElement | null>(null);
  const { palette } = activeTheme;
  const t = getUiStrings(uiLocale);
  const activeThemeCopy = getLocalizedThemeCopy(activeTheme, uiLocale);

  const hasMultipleLanguages = availableLanguages.length > 1;
  const singleLanguageEntry = availableLanguages[0] ?? null;
  const localizedSingleLang = singleLanguageEntry
    ? localizeLanguageName(singleLanguageEntry.language, uiLocale)
    : null;

  const hasMultipleMoods = availableThemeMoods.length > 1;
  const singleMoodEntry = availableThemeMoods[0] ?? null;
  const singleMoodLabel = singleMoodEntry
    ? getLocalizedMood(singleMoodEntry.mood, uiLocale).label
    : null;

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

  // Close menus automatically if active theme changes to <= 1 language or <= 1 mood
  useEffect(() => {
    if (openMenu === 'language' && !hasMultipleLanguages) {
      setOpenMenu(null);
    }
    if (openMenu === 'mood' && !hasMultipleMoods) {
      setOpenMenu(null);
    }
  }, [openMenu, hasMultipleLanguages, hasMultipleMoods]);

  // Keep totalTrackCount referenced cleanly without rendering counts to public listeners
  void totalTrackCount;

  // Full labels (sm+) and concise mobile labels (< sm) so small phones never clip into "Language: Bhoj..."
  const multiLangFullLabel =
    selectedLanguage === 'all'
      ? `${t.languagePrefix}: ${t.all}`
      : localizeLanguageName(selectedLanguage, uiLocale);
  const multiLangCompactLabel =
    selectedLanguage === 'all'
      ? uiLocale === 'hi'
        ? 'सभी भाषा'
        : 'All Lang'
      : localizeLanguageName(selectedLanguage, uiLocale);

  const singleLangFullLabel = localizedSingleLang
    ? `${t.languagePrefix}: ${localizedSingleLang}`
    : `${t.languagePrefix}: —`;
  const singleLangCompactLabel = localizedSingleLang ?? '—';

  const multiMoodFullLabel =
    selectedMood === 'all'
      ? `${t.moodPrefix}: ${t.all}`
      : getLocalizedMood(selectedMood, uiLocale).label;
  const multiMoodCompactLabel =
    selectedMood === 'all'
      ? uiLocale === 'hi'
        ? 'सभी मूड'
        : 'All Moods'
      : getLocalizedMood(selectedMood, uiLocale).label;

  const singleMoodFullLabel = singleMoodLabel
    ? `${t.moodPrefix}: ${singleMoodLabel}`
    : `${t.moodPrefix}: —`;
  const singleMoodCompactLabel = singleMoodLabel ?? '—';

  return (
    <div
      ref={barRef}
      className={`relative contents sm:flex sm:flex-nowrap sm:items-center sm:justify-center sm:gap-2 ${inTopBar ? '' : 'mt-4'}`}
    >
      {openMenu && (
        <div
          className="fixed inset-0 z-40 touch-none bg-black/45 sm:bg-transparent backdrop-blur-[2px] sm:backdrop-blur-none"
          aria-hidden="true"
          onClick={() => setOpenMenu(null)}
        />
      )}

      {/* Language Selector — strictly scoped to active theme's real songs */}
      <div className="relative min-w-0 sm:shrink-0">
        {hasMultipleLanguages ? (
          <button
            type="button"
            onClick={() => setOpenMenu((prev) => (prev === 'language' ? null : 'language'))}
            aria-expanded={openMenu === 'language'}
            aria-haspopup="listbox"
            aria-label={t.filterByLanguageAria}
            data-testid="language-filter-button"
            className={`relative ${openMenu === 'language' ? 'z-50' : 'z-10'} inline-flex items-center justify-between gap-1 sm:gap-1.5 h-[36px] w-full sm:w-[156px] px-2.5 sm:px-3 rounded-full border text-[11px] sm:text-xs font-medium transition-colors duration-150 whitespace-nowrap cursor-pointer backdrop-blur-xl focus-visible:outline-none focus-visible:ring-2 ${uiLocale === 'hi' ? 'font-hindi' : ''}`}
            style={{
              backgroundColor:
                openMenu === 'language' || selectedLanguage !== 'all'
                  ? 'rgba(255, 255, 255, 0.1)'
                  : 'rgba(255, 255, 255, 0.05)',
              borderColor:
                openMenu === 'language' || selectedLanguage !== 'all'
                  ? palette.accent
                  : 'rgba(255, 255, 255, 0.15)',
              boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.08)',
              color: palette.textPrimary,
            }}
          >
            <LanguageVectorIcon className="w-3.5 h-3.5 shrink-0" />
            <AnimatedLabel
              transitionKey={`lang-multi-${uiLocale}-${selectedLanguage}`}
              text={multiLangFullLabel}
              compactText={multiLangCompactLabel}
              className={uiLocale === 'hi' ? 'font-hindi' : ''}
            />
            <ChevronDown
              className={`w-3 h-3 shrink-0 transition-transform duration-150 ${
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
            title={
              localizedSingleLang
                ? t.onlyTooltip(activeThemeCopy.displayName, localizedSingleLang)
                : t.noTracksLoaded
            }
            className={`inline-flex items-center justify-center gap-1 sm:gap-1.5 h-[36px] w-full sm:w-[156px] px-2.5 sm:px-3 rounded-full border text-[11px] sm:text-xs font-medium whitespace-nowrap opacity-75 cursor-default backdrop-blur-xl ${uiLocale === 'hi' ? 'font-hindi' : ''}`}
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.04)',
              borderColor: 'rgba(255, 255, 255, 0.12)',
              color: palette.textMuted,
            }}
          >
            <LanguageVectorIcon className="w-3.5 h-3.5 shrink-0" />
            <AnimatedLabel
              transitionKey={`lang-single-${uiLocale}-${localizedSingleLang ?? 'none'}`}
              text={singleLangFullLabel}
              compactText={singleLangCompactLabel}
              className={uiLocale === 'hi' ? 'font-hindi' : ''}
            />
          </button>
        )}

        <AnimatePresence>
          {openMenu === 'language' && hasMultipleLanguages && (
            <motion.div
              role="listbox"
              aria-label={t.languagesIn(activeThemeCopy.displayName)}
              data-testid="language-dropdown-menu"
              initial={{ opacity: 0, y: -6, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -4, scale: 0.98 }}
              transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
              className="fixed inset-x-0 top-[96px] mx-auto w-[216px] max-w-[calc(100vw-2rem)] max-h-[min(50dvh,290px)] sm:absolute sm:inset-x-auto sm:top-auto sm:left-1/2 sm:-translate-x-1/2 sm:mt-2 sm:w-[184px] sm:max-h-[min(50vh,280px)] z-50 p-1.5 sm:p-1 rounded-2xl sm:rounded-xl border backdrop-blur-2xl backdrop-saturate-150 overflow-y-auto overscroll-contain touch-pan-y no-scrollbar"
              style={{
                backgroundColor: 'rgba(16, 13, 12, 0.94)',
                borderColor: 'rgba(255, 255, 255, 0.15)',
                boxShadow:
                  '0 18px 44px rgba(0, 0, 0, 0.7), inset 0 1px 0 rgba(255, 255, 255, 0.1)',
              }}
            >
              <div className="space-y-0.5">
                <button
                  type="button"
                  role="option"
                  aria-selected={selectedLanguage === 'all'}
                  onClick={() => {
                    onSelectLanguage('all');
                    setOpenMenu(null);
                  }}
                  className="w-full min-h-[40px] sm:min-h-0 flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl sm:rounded-lg text-left text-xs transition-colors cursor-pointer hover:bg-white/[0.06]"
                  style={{
                    backgroundColor:
                      selectedLanguage === 'all' ? 'rgba(255, 255, 255, 0.11)' : 'transparent',
                    color: '#FFFFFF',
                  }}
                >
                  <span
                    className={`font-medium truncate leading-[1.6] ${uiLocale === 'hi' ? 'font-hindi' : ''}`}
                  >
                    {t.allLanguages}
                  </span>
                  {selectedLanguage === 'all' && (
                    <Check
                      className="w-3.5 h-3.5 stroke-[2.5] shrink-0"
                      style={{ color: palette.accent }}
                      aria-hidden="true"
                    />
                  )}
                </button>

                {availableLanguages.map(({ language }) => {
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
                      className="w-full min-h-[40px] sm:min-h-0 flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl sm:rounded-lg text-left text-xs transition-colors cursor-pointer hover:bg-white/[0.06]"
                      style={{
                        backgroundColor: active ? 'rgba(255, 255, 255, 0.11)' : 'transparent',
                        color: active ? '#FFFFFF' : 'rgba(248, 250, 252, 0.86)',
                      }}
                    >
                      <span
                        className={`font-medium truncate leading-[1.6] ${uiLocale === 'hi' ? 'font-hindi' : ''}`}
                      >
                        {localizeLanguageName(language, uiLocale)}
                      </span>
                      {active && (
                        <Check
                          className="w-3.5 h-3.5 stroke-[2.5] shrink-0"
                          style={{ color: palette.accent }}
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Mood Selector — strictly scoped to moods present in THIS theme's songs */}
      <div className="relative min-w-0 sm:shrink-0">
        {hasMultipleMoods ? (
          <button
            type="button"
            onClick={() => setOpenMenu((prev) => (prev === 'mood' ? null : 'mood'))}
            aria-expanded={openMenu === 'mood'}
            aria-haspopup="listbox"
            aria-label={t.selectMoodAria}
            data-testid="mood-filter-button"
            className={`relative ${openMenu === 'mood' ? 'z-50' : 'z-10'} inline-flex items-center justify-between gap-1 sm:gap-1.5 h-[36px] w-full sm:w-[146px] px-2.5 sm:px-3 rounded-full border text-[11px] sm:text-xs font-medium transition-colors duration-150 whitespace-nowrap cursor-pointer backdrop-blur-xl focus-visible:outline-none focus-visible:ring-2 ${uiLocale === 'hi' ? 'font-hindi' : ''}`}
            style={{
              backgroundColor:
                openMenu === 'mood' || selectedMood !== 'all'
                  ? 'rgba(255, 255, 255, 0.1)'
                  : 'rgba(255, 255, 255, 0.05)',
              borderColor:
                openMenu === 'mood' || selectedMood !== 'all'
                  ? palette.accent
                  : 'rgba(255, 255, 255, 0.15)',
              boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.08)',
              color: palette.textPrimary,
            }}
          >
            <MoodVectorIcon className="w-3.5 h-3.5 shrink-0" />
            <AnimatedLabel
              transitionKey={`mood-multi-${uiLocale}-${selectedMood}`}
              text={multiMoodFullLabel}
              compactText={multiMoodCompactLabel}
              className={uiLocale === 'hi' ? 'font-hindi' : ''}
            />
            <ChevronDown
              className={`w-3 h-3 shrink-0 transition-transform duration-150 ${
                openMenu === 'mood' ? 'rotate-180' : ''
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
            data-testid="mood-filter-button"
            className={`inline-flex items-center justify-center gap-1 sm:gap-1.5 h-[36px] w-full sm:w-[146px] px-2.5 sm:px-3 rounded-full border text-[11px] sm:text-xs font-medium whitespace-nowrap opacity-75 cursor-default backdrop-blur-xl ${uiLocale === 'hi' ? 'font-hindi' : ''}`}
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.04)',
              borderColor: 'rgba(255, 255, 255, 0.12)',
              color: palette.textMuted,
            }}
          >
            <MoodVectorIcon className="w-3.5 h-3.5 shrink-0" />
            <AnimatedLabel
              transitionKey={`mood-single-${uiLocale}-${singleMoodLabel ?? 'none'}`}
              text={singleMoodFullLabel}
              compactText={singleMoodCompactLabel}
              className={uiLocale === 'hi' ? 'font-hindi' : ''}
            />
          </button>
        )}

        <AnimatePresence>
          {openMenu === 'mood' && hasMultipleMoods && (
            <motion.div
              role="listbox"
              aria-label={t.moodSelectorAria}
              data-testid="mood-dropdown-menu"
              initial={{ opacity: 0, y: -6, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -4, scale: 0.98 }}
              transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
              className="fixed inset-x-0 top-[96px] mx-auto w-[220px] max-w-[calc(100vw-2rem)] max-h-[min(50dvh,290px)] sm:absolute sm:inset-x-auto sm:top-auto sm:left-1/2 sm:-translate-x-1/2 sm:mt-2 sm:w-[192px] sm:max-h-[min(50vh,280px)] z-50 p-1.5 sm:p-1 rounded-2xl sm:rounded-xl border backdrop-blur-2xl backdrop-saturate-150 overflow-y-auto overscroll-contain touch-pan-y no-scrollbar"
              style={{
                backgroundColor: 'rgba(16, 13, 12, 0.94)',
                borderColor: 'rgba(255, 255, 255, 0.15)',
                boxShadow:
                  '0 18px 44px rgba(0, 0, 0, 0.7), inset 0 1px 0 rgba(255, 255, 255, 0.1)',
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
                  className="w-full min-h-[40px] sm:min-h-0 flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl sm:rounded-lg text-left text-xs transition-colors cursor-pointer hover:bg-white/[0.06]"
                  style={{
                    backgroundColor:
                      selectedMood === 'all' ? 'rgba(255, 255, 255, 0.11)' : 'transparent',
                    color: '#FFFFFF',
                  }}
                >
                  <span
                    className={`font-medium truncate leading-[1.6] ${uiLocale === 'hi' ? 'font-hindi' : ''}`}
                  >
                    {t.allVibes}
                  </span>
                  {selectedMood === 'all' && (
                    <Check
                      className="w-3.5 h-3.5 stroke-[2.5] shrink-0"
                      style={{ color: palette.accent }}
                      aria-hidden="true"
                    />
                  )}
                </button>

                {availableThemeMoods.map(({ mood }) => {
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
                      className="w-full min-h-[40px] sm:min-h-0 flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl sm:rounded-lg text-left text-xs transition-colors cursor-pointer hover:bg-white/[0.06]"
                      style={{
                        backgroundColor: active ? 'rgba(255, 255, 255, 0.11)' : 'transparent',
                        color: active ? '#FFFFFF' : 'rgba(248, 250, 252, 0.86)',
                      }}
                    >
                      <span
                        className={`font-medium truncate leading-[1.6] ${uiLocale === 'hi' ? 'font-hindi' : ''}`}
                      >
                        {moodCopy.label}
                      </span>
                      {active && (
                        <Check
                          className="w-3.5 h-3.5 stroke-[2.5] shrink-0"
                          style={{ color: palette.accent }}
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Desktop / Tablet Share Button — shown inside Row 2 on sm+, while mobile renders compact Share in Row 1 */}
      {onShareStation && (
        <button
          type="button"
          onClick={onShareStation}
          aria-label={t.shareAria}
          title={t.shareAria}
          data-testid="share-station-button"
          className={`${hideMobileShare ? 'hidden sm:inline-flex' : 'inline-flex'} relative z-10 items-center justify-center gap-1.5 h-[36px] w-[36px] sm:w-[88px] px-0 sm:px-3 rounded-full border text-[11px] sm:text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer backdrop-blur-xl hover:bg-white/10 active:scale-95 focus-visible:outline-none focus-visible:ring-2 ${uiLocale === 'hi' ? 'font-hindi' : ''}`}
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
          <span className="hidden sm:inline-flex flex-1 min-w-0">
            <AnimatedLabel
              transitionKey={`share-${uiLocale}-${t.shareStation}`}
              text={t.shareStation}
              className={uiLocale === 'hi' ? 'font-hindi' : ''}
            />
          </span>
        </button>
      )}
    </div>
  );
}
