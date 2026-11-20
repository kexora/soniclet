import { useEffect } from 'react';
import { Check, RefreshCw, X } from 'lucide-react';
import { MOOD_LABELS, THEMES, THEME_MAP, TIME_PERIOD_LABELS } from '../data/themes';
import type { AutoSwitchMode, MoodTag, ThemeConfig, ThemeId, TimePeriod, UserPreferences } from '../types/radio';
import { acquireScrollLock } from '../utils/scrollLock';
import { FrostedThemeDropdown } from './FrostedThemeDropdown';
import { ThemeIcon } from './ThemeIcon';

interface PreferencesModalProps {
  open: boolean;
  activeTheme: ThemeConfig;
  preferences: UserPreferences;
  onChangePreferences: (next: UserPreferences) => void;
  onTriggerAutoSwitchNow: () => void;
  onClose: () => void;
}

const MODES: Array<{ id: AutoSwitchMode; title: string; desc: string }> = [
  {
    id: 'every-n-tracks',
    title: 'Every N Songs',
    desc: 'Automatically switch to your next preferred theme after a set number of tracks.',
  },
  {
    id: 'smart-clock',
    title: 'Time-of-Day Schedule',
    desc: 'Automatically pick the station matching Morning, Workday, Evening, or Late Night.',
  },
  {
    id: 'mood-affinity',
    title: 'Mood & Like Affinity',
    desc: 'Switch to the highest-scoring theme based on your moods, Likes, and Skips.',
  },
];

export function PreferencesModal({
  open,
  activeTheme,
  preferences,
  onChangePreferences,
  onTriggerAutoSwitchNow,
  onClose,
}: PreferencesModalProps) {
  useEffect(() => {
    if (!open) return;
    const release = acquireScrollLock();
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => {
      release();
      document.removeEventListener('keydown', handleKey);
    };
  }, [open, onClose]);

  if (!open) return null;
  const { palette } = activeTheme;

  function toggleThemePreferred(themeId: ThemeId) {
    const exists = preferences.preferredThemeIds.includes(themeId);
    const nextList = exists
      ? preferences.preferredThemeIds.filter((id) => id !== themeId)
      : [...preferences.preferredThemeIds, themeId];
    onChangePreferences({
      ...preferences,
      preferredThemeIds: nextList.length > 0 ? nextList : [themeId],
    });
  }

  function toggleMood(mood: MoodTag) {
    const exists = preferences.selectedMoods.includes(mood);
    const nextMoods = exists
      ? preferences.selectedMoods.filter((m) => m !== mood)
      : [...preferences.selectedMoods, mood];
    onChangePreferences({
      ...preferences,
      selectedMoods: nextMoods,
    });
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="prefs-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="w-full max-w-2xl max-h-[88vh] overflow-y-auto overscroll-contain no-scrollbar rounded-2xl border p-5 sm:p-6 shadow-2xl"
        style={{
          backgroundColor: palette.surface,
          borderColor: palette.border,
          color: palette.textPrimary,
        }}
      >
        <div className="flex items-center justify-between gap-4 pb-3.5 border-b" style={{ borderColor: palette.border }}>
          <div>
            <h2 id="prefs-modal-title" className="text-lg sm:text-xl font-bold font-display">
              Auto-Switch &amp; Vibe Preferences
            </h2>
            <p className="text-xs mt-0.5" style={{ color: palette.textMuted }}>
              Configure how themes automatically switch based on your taste, schedule, and song history.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close preferences"
            className="p-1.5 rounded-lg cursor-pointer hover:bg-white/10"
            style={{ color: palette.textMuted }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-5 space-y-6">
          {/* Master Auto-Switch Toggle */}
          <div
            className="flex items-center justify-between gap-4 p-4 rounded-xl border"
            style={{ backgroundColor: palette.surfaceElevated, borderColor: palette.border }}
          >
            <div>
              <div className="text-sm font-semibold">Automatic Theme Switching</div>
              <div className="text-xs mt-0.5" style={{ color: palette.textMuted }}>
                Automatically transition to your next matching station while listening.
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={preferences.autoSwitchEnabled}
              aria-label="Toggle automatic theme switching"
              onClick={() =>
                onChangePreferences({
                  ...preferences,
                  autoSwitchEnabled: !preferences.autoSwitchEnabled,
                })
              }
              className="px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer transition-colors shrink-0"
              style={{
                backgroundColor: preferences.autoSwitchEnabled ? palette.accent : 'rgba(255,255,255,0.08)',
                color: preferences.autoSwitchEnabled ? palette.accentText : palette.textPrimary,
              }}
            >
              {preferences.autoSwitchEnabled ? 'Enabled' : 'Disabled'}
            </button>
          </div>

          {/* Auto-Switch Mode */}
          <div>
            <h3 className="text-sm font-semibold mb-2.5">Switching Rule</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {MODES.map((m) => {
                const active = preferences.autoSwitchMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onChangePreferences({ ...preferences, autoSwitchMode: m.id })}
                    className="p-3 rounded-xl border text-left transition-colors cursor-pointer"
                    style={{
                      backgroundColor: active ? palette.surfaceElevated : 'transparent',
                      borderColor: active ? palette.accent : palette.border,
                    }}
                  >
                    <div className="text-xs font-semibold" style={{ color: active ? palette.accent : palette.textPrimary }}>
                      {m.title}
                    </div>
                    <div className="text-[11px] mt-1 leading-relaxed" style={{ color: palette.textMuted }}>
                      {m.desc}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Songs per switch when applicable */}
          {(preferences.autoSwitchMode === 'every-n-tracks' ||
            preferences.autoSwitchMode === 'mood-affinity') && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-sm font-semibold">Switch After Songs</div>
                <div className="text-xs" style={{ color: palette.textMuted }}>
                  How many tracks play in a theme before switching automatically.
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 5].map((count) => {
                  const selected = preferences.tracksPerSwitch === count;
                  return (
                    <button
                      key={count}
                      type="button"
                      onClick={() => onChangePreferences({ ...preferences, tracksPerSwitch: count })}
                      className="px-3 py-1.5 rounded-lg border text-xs font-mono-tabular font-semibold cursor-pointer"
                      style={{
                        backgroundColor: selected ? palette.accent : 'transparent',
                        borderColor: selected ? palette.accent : palette.border,
                        color: selected ? palette.accentText : palette.textPrimary,
                      }}
                    >
                      {count} {count === 1 ? 'song' : 'songs'}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Time-of-Day Mapping */}
          {preferences.autoSwitchMode === 'smart-clock' && (
            <div>
              <h3 className="text-sm font-semibold mb-2.5">Time-of-Day Station Schedule</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(Object.keys(TIME_PERIOD_LABELS) as TimePeriod[]).map((period) => {
                  const slotTheme = THEME_MAP[preferences.timeSlots[period]] ?? activeTheme;
                  return (
                    <div
                      key={period}
                      className="flex flex-col gap-2 p-3 rounded-xl border text-xs"
                      style={{ borderColor: palette.border, backgroundColor: palette.surfaceElevated }}
                    >
                      <span className="font-semibold">
                        {TIME_PERIOD_LABELS[period].label}{' '}
                        <span className="font-mono-tabular font-normal" style={{ color: palette.textMuted }}>
                          ({TIME_PERIOD_LABELS[period].window})
                        </span>
                      </span>
                      <FrostedThemeDropdown
                        themes={THEMES}
                        selectedTheme={slotTheme}
                        activePalette={palette}
                        variant="select"
                        ariaLabel={`${TIME_PERIOD_LABELS[period].label} station`}
                        onSelect={(nextId) =>
                          onChangePreferences({
                            ...preferences,
                            timeSlots: {
                              ...preferences.timeSlots,
                              [period]: nextId,
                            },
                          })
                        }
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Mood Preferences */}
          <div>
            <h3 className="text-sm font-semibold mb-2.5">Your Preferred Moods</h3>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(MOOD_LABELS) as MoodTag[]).map((mood) => {
                const active = preferences.selectedMoods.includes(mood);
                return (
                  <button
                    key={mood}
                    type="button"
                    onClick={() => toggleMood(mood)}
                    aria-pressed={active}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer transition-colors"
                    style={{
                      backgroundColor: active ? palette.accent : 'transparent',
                      borderColor: active ? palette.accent : palette.border,
                      color: active ? palette.accentText : palette.textPrimary,
                    }}
                  >
                    {active && <Check className="w-3 h-3" aria-hidden="true" />}
                    <span>{MOOD_LABELS[mood].label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Preferred Themes in Rotation + Affinity */}
          <div>
            <h3 className="text-sm font-semibold mb-2.5">Enabled Stations &amp; Affinity Score</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {THEMES.map((t) => {
                const enabled = preferences.preferredThemeIds.includes(t.id);
                const affinity = preferences.themeAffinities[t.id] ?? 5;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => toggleThemePreferred(t.id)}
                    aria-pressed={enabled}
                    className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border text-left text-xs cursor-pointer transition-colors"
                    style={{
                      backgroundColor: enabled ? palette.surfaceElevated : 'transparent',
                      borderColor: enabled ? palette.accent : palette.border,
                      opacity: enabled ? 1 : 0.6,
                    }}
                  >
                    <span className="flex items-center gap-2 truncate font-medium">
                      <span style={{ color: t.palette.accent }}>
                        <ThemeIcon themeId={t.id} className="w-4 h-4" />
                      </span>
                      <span className="truncate">{t.name}</span>
                    </span>
                    <span className="font-mono-tabular shrink-0" style={{ color: palette.textMuted }}>
                      Score {affinity}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer actions */}
        <div
          className="mt-6 pt-4 border-t flex flex-wrap items-center justify-between gap-3"
          style={{ borderColor: palette.border }}
        >
          <button
            type="button"
            onClick={onTriggerAutoSwitchNow}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border text-xs font-semibold cursor-pointer hover:bg-white/10"
            style={{ borderColor: palette.border, color: palette.textPrimary }}
          >
            <RefreshCw className="w-3.5 h-3.5" style={{ color: palette.accent }} aria-hidden="true" />
            <span>Switch to Next Preferred Theme Now</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-lg text-xs font-semibold cursor-pointer"
            style={{ backgroundColor: palette.accent, color: palette.accentText }}
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
