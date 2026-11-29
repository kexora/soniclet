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
 * Compact, minimal Apple-style frosted glass dropdown popover anchored directly
 * below its trigger pill with tight row geometry and smooth spring motion.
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
  const compactTopbarLabel = selectedCopy.displayName;
  const fullLabel = isTopbar ? t.changeTheme : selectedCopy.displayName;

  return (
    <div
      className={`relative ${open ? 'z-50' : 'z-20'} ${isTopbar ? 'w-full sm:w-auto' : 'w-full'}`}
      ref={containerRef}
    >
      {open && isTopbar && (
        <div
          className="fixed inset-0 z-40 touch-none bg-transparent"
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
            ? `relative ${open ? 'z-50 apple-glass-pill-active' : 'z-10 apple-glass-pill'} inline-flex items-center justify-center gap-1.5 h-[34px] sm:h-[36px] w-full sm:w-[152px] px-2.5 sm:px-3 rounded-full border text-[11px] sm:text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2`
            : `relative ${open ? 'z-50 apple-glass-pill-active' : 'z-10 apple-glass-pill'} w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs font-medium cursor-pointer focus-visible:outline-none focus-visible:ring-2`
        }
        style={{
          borderColor: open ? activePalette.accent : 'rgba(255, 255, 255, 0.22)',
          color: activePalette.textPrimary,
        }}
      >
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
          transitionKey={`${uiLocale}-${fullLabel}-${compactTopbarLabel}`}
          text={fullLabel}
          compactText={isTopbar ? compactTopbarLabel : undefined}
          className={uiLocale === 'hi' ? 'font-hindi' : ''}
          align={isTopbar ? 'center' : 'left'}
        />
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
            initial={{ opacity: 0, y: -4, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -3, scale: 0.97 }}
            transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
            className={`apple-glass-menu z-50 p-1 rounded-xl border overflow-y-auto overscroll-contain touch-pan-y no-scrollbar ${
              isTopbar
                ? 'absolute top-full left-1/2 -translate-x-1/2 mt-1.5 w-[168px] sm:w-[188px] max-w-[calc(100vw-1.5rem)] max-h-[min(48dvh,260px)]'
                : 'absolute top-full mt-1.5 left-0 right-0 w-full min-w-[168px] max-h-[min(48dvh,260px)]'
            }`}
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
                    className="w-full h-[30px] sm:h-[32px] flex items-center justify-between gap-1.5 px-2.5 rounded-lg text-left transition-colors duration-100 cursor-pointer focus-visible:outline-none"
                    style={{
                      backgroundColor: isSelected
                        ? 'rgba(255, 255, 255, 0.14)'
                        : isFocused
                          ? 'rgba(255, 255, 255, 0.07)'
                          : 'transparent',
                    }}
                  >
                    <span className="flex items-center gap-1.5 min-w-0">
                      <span
                        className="flex items-center justify-center shrink-0"
                        style={{ color: themeItem.palette.accent }}
                      >
                        <ThemeIcon
                          themeId={themeItem.id}
                          iconId={themeItem.iconId}
                          className="w-3 h-3 sm:w-3.5 sm:h-3.5"
                        />
                      </span>
                      <span
                        className={`text-[11px] sm:text-xs font-medium truncate leading-[1.45] ${uiLocale === 'hi' ? 'font-hindi' : ''}`}
                        style={{
                          color: isSelected ? '#FFFFFF' : 'rgba(248, 250, 252, 0.88)',
                        }}
                      >
                        {itemCopy.displayName}
                      </span>
                    </span>

                    {isSelected && (
                      <Check
                        className="w-3 h-3 stroke-[2.5] shrink-0"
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
