import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, ChevronDown, Search, X } from 'lucide-react';

export interface ModernSelectOption<T extends string = string> {
  value: T;
  label: string;
  sublabel?: string;
  badge?: string;
  accentColor?: string;
  disabled?: boolean;
}

interface ModernSelectProps<T extends string = string> {
  value: T;
  options: Array<ModernSelectOption<T>>;
  onChange: (value: T) => void;
  placeholder?: string;
  ariaLabel: string;
  sheetTitle?: string;
  icon?: ReactNode;
  searchable?: boolean;
  disabled?: boolean;
  compact?: boolean;
  align?: 'left' | 'right';
  className?: string;
  testId?: string;
}

export function ModernSelect<T extends string = string>({
  value,
  options,
  onChange,
  placeholder = 'Select...',
  ariaLabel,
  sheetTitle,
  icon,
  searchable,
  disabled = false,
  compact = false,
  align = 'left',
  className = '',
  testId,
}: ModernSelectProps<T>) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const searchRef = useRef<HTMLInputElement | null>(null);
  const listboxId = useId();

  const selectedOption = useMemo(
    () => options.find((opt) => opt.value === value) ?? null,
    [options, value],
  );

  const showSearch = searchable ?? options.length >= 7;

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        (opt.sublabel?.toLowerCase().includes(q) ?? false) ||
        (opt.badge?.toLowerCase().includes(q) ?? false),
    );
  }, [options, query]);

  useEffect(() => {
    if (!open) {
      setQuery('');
      return;
    }
    const idx = filteredOptions.findIndex((o) => o.value === value);
    setActiveIndex(idx >= 0 ? idx : 0);

    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node | null;
      if (rootRef.current && target && !rootRef.current.contains(target)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setOpen(false);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) =>
          filteredOptions.length === 0 ? 0 : (prev + 1) % filteredOptions.length,
        );
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) =>
          filteredOptions.length === 0
            ? 0
            : (prev - 1 + filteredOptions.length) % filteredOptions.length,
        );
      } else if (e.key === 'Enter') {
        const pick = filteredOptions[activeIndex];
        if (pick && !pick.disabled) {
          e.preventDefault();
          onChange(pick.value);
          setOpen(false);
        }
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, filteredOptions, activeIndex, value, onChange]);

  useEffect(() => {
    if (open && showSearch && window.innerWidth >= 640) {
      const timer = window.setTimeout(() => searchRef.current?.focus(), 40);
      return () => window.clearTimeout(timer);
    }
  }, [open, showSearch]);

  const handleSelect = (opt: ModernSelectOption<T>) => {
    if (opt.disabled) return;
    onChange(opt.value);
    setOpen(false);
  };

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        data-testid={testId}
        onClick={() => setOpen((prev) => !prev)}
        className={`w-full inline-flex items-center justify-between gap-2 rounded-xl border text-left transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/60 disabled:opacity-45 disabled:cursor-not-allowed ${
          compact ? 'min-h-[42px] px-3 py-2 text-xs' : 'min-h-[44px] px-3.5 py-2.5 text-sm'
        } ${
          open
            ? 'bg-[#1f1a17] border-amber-500/65 text-white shadow-[0_0_0_1px_rgba(245,158,11,0.2)]'
            : 'bg-[#151210] border-white/12 text-stone-100 hover:border-white/24 hover:bg-[#1a1614]'
        }`}
      >
        <span className="flex items-center gap-2 min-w-0 flex-1">
          {selectedOption?.accentColor ? (
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/20"
              style={{ backgroundColor: selectedOption.accentColor }}
              aria-hidden="true"
            />
          ) : icon ? (
            <span className="text-stone-400 shrink-0" aria-hidden="true">
              {icon}
            </span>
          ) : null}
          <span className="truncate font-medium">
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </span>
        <ChevronDown
          className={`w-4 h-4 text-stone-400 shrink-0 transition-transform duration-200 ${
            open ? 'rotate-180 text-amber-400' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      <AnimatePresence>
        {open && (
          <>
            {/* Mobile backdrop overlay */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={() => setOpen(false)}
              className="sm:hidden fixed inset-0 z-[65] bg-black/65 backdrop-blur-xs"
              aria-hidden="true"
            />

            {/* Dropdown Panel: Bottom Sheet on Mobile (<640px), Frosted Popover on Desktop (>=640px) */}
            <motion.div
              id={listboxId}
              role="listbox"
              aria-label={ariaLabel}
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.98 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className={`fixed inset-x-0 bottom-0 z-[70] rounded-t-3xl border-t border-white/15 bg-[#161311]/98 backdrop-blur-2xl shadow-[0_-20px_60px_rgba(0,0,0,0.75)] flex flex-col max-h-[75dvh] sm:absolute sm:inset-x-auto sm:bottom-auto sm:top-[calc(100%+6px)] sm:z-[60] sm:min-w-full sm:w-max sm:max-w-[320px] sm:rounded-2xl sm:border sm:border-white/15 sm:shadow-[0_18px_48px_rgba(0,0,0,0.7)] sm:max-h-[300px] ${
                align === 'right' ? 'sm:right-0' : 'sm:left-0'
              }`}
              style={{ paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))' }}
            >
              {/* Mobile Drag Handle & Sheet Title */}
              <div className="sm:hidden pt-2.5 pb-2 px-4 border-b border-white/10">
                <div className="w-10 h-1 rounded-full bg-white/20 mx-auto mb-2.5" aria-hidden="true" />
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-white">
                    {sheetTitle || ariaLabel}
                  </span>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    aria-label="Close selector"
                    className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-xl text-stone-400 hover:text-white hover:bg-white/10"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Optional Search Bar */}
              {showSearch && (
                <div className="p-2.5 sm:p-2 border-b border-white/10">
                  <div className="relative">
                    <Search
                      className="w-3.5 h-3.5 text-stone-500 absolute left-3 top-1/2 -translate-y-1/2"
                      aria-hidden="true"
                    />
                    <input
                      ref={searchRef}
                      type="search"
                      value={query}
                      onChange={(e) => {
                        setQuery(e.target.value);
                        setActiveIndex(0);
                      }}
                      placeholder="Filter options..."
                      className="w-full pl-8 pr-3 py-2 sm:py-1.5 rounded-xl bg-white/[0.05] border border-white/10 text-xs text-white placeholder:text-stone-500 focus:outline-none focus:border-amber-500/60"
                    />
                  </div>
                </div>
              )}

              {/* Scrollable Options List */}
              <div className="overflow-y-auto p-1.5 space-y-0.5 overscroll-contain">
                {filteredOptions.length === 0 ? (
                  <div className="py-6 text-center text-xs text-stone-500">
                    No matching options
                  </div>
                ) : (
                  filteredOptions.map((opt, idx) => {
                    const isSelected = opt.value === value;
                    const isHighlighted = idx === activeIndex;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        disabled={opt.disabled}
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => handleSelect(opt)}
                        className={`w-full min-h-[46px] sm:min-h-[38px] px-3 py-2 rounded-xl flex items-center justify-between gap-2.5 text-left transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                          isSelected
                            ? 'bg-amber-500/18 text-amber-200 border border-amber-500/30'
                            : isHighlighted
                              ? 'bg-white/[0.07] text-white border border-transparent'
                              : 'text-stone-300 hover:bg-white/[0.05] hover:text-white border border-transparent'
                        }`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0 flex-1">
                          {opt.accentColor && (
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/25"
                              style={{ backgroundColor: opt.accentColor }}
                              aria-hidden="true"
                            />
                          )}
                          <span className="min-w-0 flex-1">
                            <span className="block text-sm sm:text-xs font-medium truncate">
                              {opt.label}
                            </span>
                            {opt.sublabel && (
                              <span className="block text-[11px] text-stone-400 truncate font-hindi">
                                {opt.sublabel}
                              </span>
                            )}
                          </span>
                        </span>

                        <span className="flex items-center gap-2 shrink-0">
                          {opt.badge && (
                            <span className="text-[11px] font-mono-tabular text-stone-400">
                              {opt.badge}
                            </span>
                          )}
                          {isSelected && (
                            <Check className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
                          )}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
