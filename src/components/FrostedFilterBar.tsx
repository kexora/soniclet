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

  // Full labels (sm+) and balanced 2-column mobile labels (< sm)
  const multiLangFullLabel =
    selectedLanguage === 'all'
      ? `${t.languagePrefix}: ${t.all}`
      : localizeLanguageName(selectedLanguage, uiLocale);
  const multiLangCompactLabel =
    selectedLanguage === 'all'
      ? `${t.languagePrefix}: ${t.all}`
      : `${t.languagePrefix}: ${localizeLanguageName(selectedLanguage, uiLocale)}`;

  const singleLangFullLabel = localizedSingleLang
    ? `${t.languagePrefix}: ${localizedSingleLang}`
    : `${t.languagePrefix}: —`;

  const multiMoodFullLabel =
    selectedMood === 'all'
      ? `${t.moodPrefix}: ${t.all}`
      : getLocalizedMood(selectedMood, uiLocale).label;
  const multiMoodCompactLabel =
    selectedMood === 'all'
      ? `${t.moodPrefix}: ${t.all}`
      : `${t.moodPrefix}: ${getLocalizedMood(selectedMood, uiLocale).label}`;

  const singleMoodFullLabel = singleMoodLabel
    ? `${t.moodPrefix}: ${singleMoodLabel}`
    : `${t.moodPrefix}: —`;

  return (
    <div
      ref={barRef}
      className={`relative contents sm:flex sm:flex-nowrap sm:items-center sm:justify-center sm:gap-2 ${inTopBar ? '' : 'mt-4'}`}
    >
      {openMenu && (
        <div
          className="fixed inset-0 z-40 touch-none bg-transparent"
          aria-hidden="true"
          onClick={() => setOpenMenu(null)}
        />
      )}

      {/* Language Selector — strictly scoped to active theme's real songs */}
      <div className={`relative min-w-0 sm:shrink-0 ${openMenu === 'language' ? 'z-50' : 'z-10'}`}>
        {hasMultipleLanguages ? (
          <button
            type="button"
            onClick={() => setOpenMenu((prev) => (prev === 'language' ? null : 'language'))}
            aria-expanded={openMenu === 'language'}
            aria-haspopup="listbox"
            aria-label={t.filterByLanguageAria}
            data-testid="language-filter-button"
            className={`relative ${
              openMenu === 'language'
                ? 'z-50 apple-glass-pill-active'
                : selectedLanguage !== 'all'
                  ? 'z-10 apple-glass-pill-active'
                  : 'z-10 apple-glass-pill'
            } inline-flex items-center justify-center gap-1.5 h-[34px] sm:h-[36px] w-full sm:w-[156px] px-2.5 sm:px-3 rounded-full border text-[11px] sm:text-xs font-medium whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 ${uiLocale === 'hi' ? 'font-hindi' : ''}`}
            style={{
              borderColor:
                openMenu === 'language' || selectedLanguage !== 'all'
                  ? palette.accent
                  : 'rgba(255, 255, 255, 0.22)',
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
            className={`apple-glass-pill inline-flex items-center justify-center gap-1.5 h-[34px] sm:h-[36px] w-full sm:w-[156px] px-2.5 sm:px-3 rounded-full border text-[11px] sm:text-xs font-medium whitespace-nowrap opacity-90 cursor-default ${uiLocale === 'hi' ? 'font-hindi' : ''}`}
            style={{
              borderColor: 'rgba(255, 255, 255, 0.2)',
              color: palette.textPrimary,
            }}
          >
            <LanguageVectorIcon className="w-3.5 h-3.5 shrink-0" />
            <AnimatedLabel
              transitionKey={`lang-single-${uiLocale}-${localizedSingleLang ?? 'none'}`}
              text={singleLangFullLabel}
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
              initial={{ opacity: 0, y: -4, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -3, scale: 0.97 }}
              transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
              className="apple-glass-menu absolute top-full left-0 sm:left-1/2 sm:-translate-x-1/2 mt-1.5 w-full min-w-[138px] max-w-[168px] sm:w-[164px] max-h-[min(46dvh,240px)] z-50 p-1 rounded-xl border overflow-y-auto overscroll-contain touch-pan-y no-scrollbar"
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
                  className="w-full h-[30px] sm:h-[31px] flex items-center justify-between gap-1.5 px-2.5 rounded-lg text-left text-[11px] sm:text-xs transition-colors cursor-pointer hover:bg-white/[0.07]"
                  style={{
                    backgroundColor:
                      selectedLanguage === 'all' ? 'rgba(255, 255, 255, 0.14)' : 'transparent',
                    color: '#FFFFFF',
                  }}
                >
                  <span
                    className={`font-medium truncate leading-[1.45] ${uiLocale === 'hi' ? 'font-hindi' : ''}`}
                  >
                    {t.allLanguages}
                  </span>
                  {selectedLanguage === 'all' && (
                    <Check
                      className="w-3 h-3 stroke-[2.5] shrink-0"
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
                      className="w-full h-[30px] sm:h-[31px] flex items-center justify-between gap-1.5 px-2.5 rounded-lg text-left text-[11px] sm:text-xs transition-colors cursor-pointer hover:bg-white/[0.07]"
                      style={{
                        backgroundColor: active ? 'rgba(255, 255, 255, 0.14)' : 'transparent',
                        color: active ? '#FFFFFF' : 'rgba(248, 250, 252, 0.88)',
                      }}
                    >
                      <span
                        className={`font-medium truncate leading-[1.45] ${uiLocale === 'hi' ? 'font-hindi' : ''}`}
                      >
                        {localizeLanguageName(language, uiLocale)}
                      </span>
                      {active && (
                        <Check
                          className="w-3 h-3 stroke-[2.5] shrink-0"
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
      <div className={`relative min-w-0 sm:shrink-0 ${openMenu === 'mood' ? 'z-50' : 'z-10'}`}>
        {hasMultipleMoods ? (
          <button
            type="button"
            onClick={() => setOpenMenu((prev) => (prev === 'mood' ? null : 'mood'))}
            aria-expanded={openMenu === 'mood'}
            aria-haspopup="listbox"
            aria-label={t.selectMoodAria}
            data-testid="mood-filter-button"
            className={`relative ${
              openMenu === 'mood'
                ? 'z-50 apple-glass-pill-active'
                : selectedMood !== 'all'
                  ? 'z-10 apple-glass-pill-active'
                  : 'z-10 apple-glass-pill'
            } inline-flex items-center justify-center gap-1.5 h-[34px] sm:h-[36px] w-full sm:w-[146px] px-2.5 sm:px-3 rounded-full border text-[11px] sm:text-xs font-medium whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 ${uiLocale === 'hi' ? 'font-hindi' : ''}`}
            style={{
              borderColor:
                openMenu === 'mood' || selectedMood !== 'all'
                  ? palette.accent
                  : 'rgba(255, 255, 255, 0.22)',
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
            className={`apple-glass-pill inline-flex items-center justify-center gap-1.5 h-[34px] sm:h-[36px] w-full sm:w-[146px] px-2.5 sm:px-3 rounded-full border text-[11px] sm:text-xs font-medium whitespace-nowrap opacity-90 cursor-default ${uiLocale === 'hi' ? 'font-hindi' : ''}`}
            style={{
              borderColor: 'rgba(255, 255, 255, 0.2)',
              color: palette.textPrimary,
            }}
          >
            <MoodVectorIcon className="w-3.5 h-3.5 shrink-0" />
            <AnimatedLabel
              transitionKey={`mood-single-${uiLocale}-${singleMoodLabel ?? 'none'}`}
              text={singleMoodFullLabel}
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
              initial={{ opacity: 0, y: -4, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -3, scale: 0.97 }}
              transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
              className="apple-glass-menu absolute top-full right-0 sm:right-auto sm:left-1/2 sm:-translate-x-1/2 mt-1.5 w-full min-w-[138px] max-w-[168px] sm:w-[164px] max-h-[min(48dvh,252px)] z-50 p-1 rounded-xl border overflow-y-auto overscroll-contain touch-pan-y no-scrollbar"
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
                  className="w-full h-[30px] sm:h-[31px] flex items-center justify-between gap-1.5 px-2.5 rounded-lg text-left text-[11px] sm:text-xs transition-colors cursor-pointer hover:bg-white/[0.07]"
                  style={{
                    backgroundColor:
                      selectedMood === 'all' ? 'rgba(255, 255, 255, 0.14)' : 'transparent',
                    color: '#FFFFFF',
                  }}
                >
                  <span
                    className={`font-medium truncate leading-[1.45] ${uiLocale === 'hi' ? 'font-hindi' : ''}`}
                  >
                    {t.allVibes}
                  </span>
                  {selectedMood === 'all' && (
                    <Check
                      className="w-3 h-3 stroke-[2.5] shrink-0"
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
                      className="w-full h-[30px] sm:h-[31px] flex items-center justify-between gap-1.5 px-2.5 rounded-lg text-left text-[11px] sm:text-xs transition-colors cursor-pointer hover:bg-white/[0.07]"
                      style={{
                        backgroundColor: active ? 'rgba(255, 255, 255, 0.14)' : 'transparent',
                        color: active ? '#FFFFFF' : 'rgba(248, 250, 252, 0.88)',
                      }}
                    >
                      <span
                        className={`font-medium truncate leading-[1.45] ${uiLocale === 'hi' ? 'font-hindi' : ''}`}
                      >
                        {moodCopy.label}
                      </span>
                      {active && (
                        <Check
                          className="w-3 h-3 stroke-[2.5] shrink-0"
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

      {/* Desktop / Tablet Share Button — shown inside Row 2 on sm+, while mobile renders compact Share circle in Row 1 */}
      {onShareStation && (
        <button
          type="button"
          onClick={onShareStation}
          aria-label={t.shareAria}
          title={t.shareAria}
          data-testid="share-station-button"
          className={`${hideMobileShare ? 'hidden sm:inline-flex' : 'inline-flex'} apple-glass-pill relative z-10 items-center justify-center gap-1.5 h-[34px] sm:h-[36px] w-[34px] sm:w-[88px] px-0 sm:px-3 rounded-full border text-[11px] sm:text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer active:scale-95 focus-visible:outline-none focus-visible:ring-2 ${uiLocale === 'hi' ? 'font-hindi' : ''}`}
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
          <span className="hidden sm:inline-flex min-w-0">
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
