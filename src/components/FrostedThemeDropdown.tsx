import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, ChevronDown } from 'lucide-react';
import type { ThemeConfig, ThemeId } from '../types/radio';
import { getLocalizedThemeCopy, getUiStrings, type UiLocale } from '../utils/i18n';
import { acquireScrollLock } from '../utils/scrollLock';
import { ThemeIcon } from './ThemeIcon';

interface FrostedThemeDropdownProps {
  themes: ThemeConfig[];
  selectedTheme: ThemeConfig;
  activePalette: ThemeConfig['palette'];
  onSelect: (themeId: ThemeId) => void;
  variant?: 'topbar' | 'select';
  uiLocale?: UiLocale;
  ariaLabel?: string;
}

/**
 * Custom iOS-style frosted glass dropdown with backdrop blur, specular rim,
 * and smooth spring motion.
 */
export function FrostedThemeDropdown({
  themes,
  selectedTheme,
  activePalette,
  onSelect,
  variant = 'topbar',
  uiLocale = 'en',
  ariaLabel = 'Select radio theme',
}: FrostedThemeDropdownProps) {
  const t = getUiStrings(uiLocale);
  const selectedCopy = getLocalizedThemeCopy(selectedTheme, uiLocale);
  const [open, setOpen] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState(() =>
    Math.max(0, themes.findIndex((t) => t.id === selectedTheme.id)),
  );
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;

    const releaseScroll = acquireScrollLock();

    function handleOutside(e: PointerEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setOpen(false);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setFocusedIndex((prev) => (prev + 1) % themes.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setFocusedIndex((prev) => (prev - 1 + themes.length) % themes.length);
      } else if (e.key === 'Enter') {
        const picked = themes[focusedIndex];
        if (picked) {
          onSelect(picked.id);
          setOpen(false);
        }
      }
    }

    document.addEventListener('pointerdown', handleOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      releaseScroll();
      document.removeEventListener('pointerdown', handleOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, focusedIndex, themes, onSelect]);

  const isTopbar = variant === 'topbar';

  return (
    <div className="relative" ref={containerRef}>
      {open && isTopbar && (
        <div
          className="fixed inset-0 z-40 touch-none bg-black/45 sm:bg-transparent backdrop-blur-[2px] sm:backdrop-blur-none"
          aria-hidden="true"
          onClick={() => setOpen(false)}
        />
      )}
      <button
        type="button"
        onClick={() => {
          setFocusedIndex(Math.max(0, themes.findIndex((t) => t.id === selectedTheme.id)));
          setOpen((prev) => !prev);
        }}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label={isTopbar ? t.changeTheme : ariaLabel}
        className={
          isTopbar
            ? `relative ${open ? 'z-50' : 'z-10'} inline-flex items-center gap-1.5 sm:gap-2.5 px-3 sm:px-5 py-1.5 sm:py-2 rounded-full border text-xs sm:text-sm font-medium transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer backdrop-blur-xl focus-visible:outline-none focus-visible:ring-2`
            : `relative ${open ? 'z-50' : 'z-10'} w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs font-medium transition-all duration-150 cursor-pointer backdrop-blur-xl focus-visible:outline-none focus-visible:ring-2`
        }
        style={{
          backgroundColor: open ? 'rgba(255, 255, 255, 0.1)' : 'rgba(255, 255, 255, 0.05)',
          borderColor: open ? activePalette.accent : 'rgba(255, 255, 255, 0.16)',
          boxShadow: open
            ? `0 8px 24px rgba(0, 0, 0, 0.35), inset 0 1px 0 rgba(255, 255, 255, 0.16)`
            : `inset 0 1px 0 rgba(255, 255, 255, 0.08)`,
          color: activePalette.textPrimary,
        }}
      >
        <span className="flex items-center gap-1.5 sm:gap-2 truncate">
          <span
            className="w-5 h-5 rounded-full flex items-center justify-center shrink-0"
            style={{
              backgroundColor: `${selectedTheme.palette.accent}22`,
              color: selectedTheme.palette.accent,
            }}
          >
            <ThemeIcon themeId={selectedTheme.id} className="w-3.5 h-3.5" />
          </span>
          <span className={`truncate ${uiLocale === 'hi' ? 'font-hindi' : ''}`}>
            {isTopbar ? t.changeTheme : selectedCopy.displayName}
          </span>
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 shrink-0 transition-transform duration-200 ${
            open ? 'rotate-180' : ''
          }`}
          style={{ color: activePalette.textMuted }}
          aria-hidden="true"
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="listbox"
            aria-label={ariaLabel}
            initial={{ opacity: 0, y: -8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className={`z-50 p-1.5 rounded-2xl border backdrop-blur-2xl backdrop-saturate-150 overflow-y-auto overscroll-contain touch-pan-y no-scrollbar ${
              isTopbar
                ? 'fixed inset-x-3 top-[108px] mx-auto w-auto max-w-[380px] max-h-[min(60dvh,400px)] sm:absolute sm:inset-x-auto sm:top-auto sm:left-1/2 sm:-translate-x-1/2 sm:mt-2.5 sm:w-68 sm:max-w-[calc(100vw-1.5rem)] sm:max-h-[min(70vh,420px)]'
                : 'absolute mt-2.5 left-0 right-0 w-full min-w-[220px] max-h-[min(60dvh,380px)]'
            }`}
            style={{
              backgroundColor: 'rgba(18, 15, 14, 0.86)',
              borderColor: 'rgba(255, 255, 255, 0.18)',
              boxShadow:
                '0 24px 64px rgba(0, 0, 0, 0.72), 0 4px 16px rgba(0, 0, 0, 0.38), inset 0 1px 0 rgba(255, 255, 255, 0.18)',
            }}
          >
            <div className="space-y-0.5">
              {themes.map((themeItem, idx) => {
                const isSelected = themeItem.id === selectedTheme.id;
                const isFocused = idx === focusedIndex;

                return (
                  <button
                    key={themeItem.id}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onMouseEnter={() => setFocusedIndex(idx)}
                    onClick={() => {
                      onSelect(themeItem.id);
                      setOpen(false);
                    }}
                    className="w-full min-h-[44px] sm:min-h-0 flex items-center justify-between gap-3 px-3 sm:px-2.5 py-2.5 sm:py-2 rounded-xl text-left transition-all duration-150 cursor-pointer focus-visible:outline-none"
                    style={{
                      backgroundColor: isSelected
                        ? 'rgba(255, 255, 255, 0.12)'
                        : isFocused
                          ? 'rgba(255, 255, 255, 0.07)'
                          : 'transparent',
                      boxShadow: isSelected
                        ? 'inset 0 1px 0 rgba(255, 255, 255, 0.12)'
                        : 'none',
                    }}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border"
                        style={{
                          backgroundColor: `${themeItem.palette.accent}1E`,
                          borderColor: `${themeItem.palette.accent}45`,
                          color: themeItem.palette.accent,
                        }}
                      >
                        <ThemeIcon themeId={themeItem.id} className="w-4 h-4" />
                      </span>
                      <span className="min-w-0">
                        {(() => {
                          const itemCopy = getLocalizedThemeCopy(themeItem, uiLocale);
                          return (
                            <>
                              <span
                                className={`block text-xs sm:text-sm font-semibold truncate ${uiLocale === 'hi' ? 'font-hindi' : ''}`}
                                style={{
                                  color: isSelected ? '#FFFFFF' : 'rgba(248, 250, 252, 0.9)',
                                }}
                              >
                                {itemCopy.displayName}
                              </span>
                              <span
                                className={`block text-[11px] truncate ${uiLocale === 'hi' ? 'font-hindi' : ''}`}
                                style={{ color: 'rgba(226, 232, 240, 0.56)' }}
                              >
                                {itemCopy.dropdownSubtitle}
                              </span>
                            </>
                          );
                        })()}
                      </span>
                    </span>

                    {isSelected && (
                      <span
                        className="w-5 h-5 rounded-full flex items-center justify-center shrink-0"
                        style={{
                          backgroundColor: themeItem.palette.accent,
                          color: themeItem.palette.accentText,
                        }}
                      >
                        <Check className="w-3 h-3 stroke-[2.75]" aria-hidden="true" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
