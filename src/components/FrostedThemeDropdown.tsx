import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, ChevronDown } from 'lucide-react';
import type { ThemeConfig, ThemeId } from '../types/radio';
import { getLocalizedThemeCopy, getUiStrings, type UiLocale } from '../utils/i18n';
import { acquireScrollLock } from '../utils/scrollLock';
import { AnimatedLabel } from './AnimatedLabel';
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
 * responsive mobile sizing, and smooth spring motion.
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
    Math.max(0, themes.findIndex((item) => item.id === selectedTheme.id)),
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
  const compactTopbarLabel = uiLocale === 'hi' ? 'थीम' : 'Theme';
  const fullLabel = isTopbar ? t.changeTheme : selectedCopy.displayName;

  return (
    <div className={`relative ${isTopbar ? 'w-full sm:w-auto' : 'w-full'}`} ref={containerRef}>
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
          setFocusedIndex(Math.max(0, themes.findIndex((item) => item.id === selectedTheme.id)));
          setOpen((prev) => !prev);
        }}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label={isTopbar ? t.changeTheme : ariaLabel}
        className={
          isTopbar
            ? `relative ${open ? 'z-50' : 'z-10'} inline-flex items-center justify-between gap-1 sm:gap-1.5 h-[36px] w-full sm:w-[152px] px-2.5 sm:px-3 rounded-full border text-[11px] sm:text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer backdrop-blur-xl focus-visible:outline-none focus-visible:ring-2`
            : `relative ${open ? 'z-50' : 'z-10'} w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs font-medium transition-all duration-150 cursor-pointer backdrop-blur-xl focus-visible:outline-none focus-visible:ring-2`
        }
        style={{
          backgroundColor: open ? 'rgba(255, 255, 255, 0.1)' : 'rgba(255, 255, 255, 0.05)',
          borderColor: open ? activePalette.accent : 'rgba(255, 255, 255, 0.15)',
          boxShadow: open
            ? '0 6px 18px rgba(0, 0, 0, 0.32), inset 0 1px 0 rgba(255, 255, 255, 0.14)'
            : 'inset 0 1px 0 rgba(255, 255, 255, 0.08)',
          color: activePalette.textPrimary,
        }}
      >
        <span className="flex items-center gap-1.5 min-w-0 flex-1">
          <span
            className="flex items-center justify-center shrink-0"
            style={{ color: selectedTheme.palette.accent }}
          >
            <ThemeIcon
              themeId={selectedTheme.id}
              iconId={selectedTheme.iconId}
              className="w-3.5 h-3.5"
            />
          </span>
          <AnimatedLabel
            transitionKey={`${uiLocale}-${fullLabel}`}
            text={fullLabel}
            compactText={isTopbar ? compactTopbarLabel : undefined}
            className={uiLocale === 'hi' ? 'font-hindi' : ''}
            align={isTopbar ? 'center' : 'left'}
          />
        </span>
        <ChevronDown
          className={`w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0 transition-transform duration-150 ${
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
            data-testid="theme-dropdown-menu"
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
            className={`z-50 p-1.5 rounded-2xl sm:rounded-xl border backdrop-blur-2xl backdrop-saturate-150 overflow-y-auto overscroll-contain touch-pan-y no-scrollbar ${
              isTopbar
                ? 'fixed inset-x-0 top-[96px] mx-auto w-[240px] max-w-[calc(100vw-2rem)] max-h-[min(54dvh,340px)] sm:absolute sm:inset-x-auto sm:top-auto sm:left-1/2 sm:-translate-x-1/2 sm:mt-2 sm:w-[216px] sm:max-h-[min(55vh,320px)]'
                : 'absolute mt-2 left-0 right-0 w-full min-w-[200px] max-h-[min(52dvh,300px)]'
            }`}
            style={{
              backgroundColor: 'rgba(16, 13, 12, 0.94)',
              borderColor: 'rgba(255, 255, 255, 0.15)',
              boxShadow:
                '0 18px 44px rgba(0, 0, 0, 0.7), inset 0 1px 0 rgba(255, 255, 255, 0.1)',
            }}
          >
            <div className="space-y-0.5">
              {themes.map((themeItem, idx) => {
                const isSelected = themeItem.id === selectedTheme.id;
                const isFocused = idx === focusedIndex;
                const itemCopy = getLocalizedThemeCopy(themeItem, uiLocale);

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
                    className="w-full min-h-[40px] sm:min-h-0 flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl sm:rounded-lg text-left transition-colors duration-100 cursor-pointer focus-visible:outline-none"
                    style={{
                      backgroundColor: isSelected
                        ? 'rgba(255, 255, 255, 0.11)'
                        : isFocused
                          ? 'rgba(255, 255, 255, 0.06)'
                          : 'transparent',
                    }}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span
                        className="flex items-center justify-center shrink-0"
                        style={{ color: themeItem.palette.accent }}
                      >
                        <ThemeIcon
                          themeId={themeItem.id}
                          iconId={themeItem.iconId}
                          className="w-3.5 h-3.5"
                        />
                      </span>
                      <span
                        className={`text-xs font-medium truncate leading-[1.6] ${uiLocale === 'hi' ? 'font-hindi' : ''}`}
                        style={{
                          color: isSelected ? '#FFFFFF' : 'rgba(248, 250, 252, 0.86)',
                        }}
                      >
                        {itemCopy.displayName}
                      </span>
                    </span>

                    {isSelected && (
                      <Check
                        className="w-3.5 h-3.5 stroke-[2.5] shrink-0"
                        style={{ color: themeItem.palette.accent }}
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
  );
}
