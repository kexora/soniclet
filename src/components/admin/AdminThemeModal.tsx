import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Clock, Volume2, X } from 'lucide-react';
import { MOOD_LABELS, TIME_PERIOD_LABELS } from '../../data/themes';
import type { FirestoreThemeDoc, ThemeFormInput } from '../../types/firebase';
import type { MoodTag, SfxKind, TimePeriod } from '../../types/radio';
import {
  slugifyThemeId,
  VALID_MOODS,
  VALID_SFX_KINDS,
  VALID_TIME_PERIODS,
} from '../../utils/firebaseCatalog';
import { ModernSelect, type ModernSelectOption } from './ModernSelect';

interface AdminThemeModalProps {
  open: boolean;
  editingTheme: FirestoreThemeDoc | null;
  defaultSortOrder: number;
  onClose: () => void;
  onSubmit: (input: ThemeFormInput, isEdit: boolean) => Promise<void>;
}

const SFX_LABELS: Record<SfxKind, string> = {
  snip: 'Snip & Spray (Salon)',
  horn: 'Highway Horn',
  dholak: 'Dholak Drop',
  whistle: 'Pressure Whistle',
  hammer: 'Hammer Tap',
  radio: 'Vintage Radio Dial',
  ping: 'Slack Ping',
};

export function AdminThemeModal({
  open,
  editingTheme,
  defaultSortOrder,
  onClose,
  onSubmit,
}: AdminThemeModalProps) {
  const [name, setName] = useState('');
  const [hindiTitle, setHindiTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [topKicker, setTopKicker] = useState('');
  const [subKicker, setSubKicker] = useState('');
  const [description, setDescription] = useState('');
  const [sfxKind, setSfxKind] = useState<SfxKind>('horn');
  const [sfxEnglishLabel, setSfxEnglishLabel] = useState('Horn OK Please');
  const [sfxHindiLabel, setSfxHindiLabel] = useState('हॉर्न बजाएं');
  const [moods, setMoods] = useState<MoodTag[]>(['chill']);
  const [bestTimePeriod, setBestTimePeriod] = useState<TimePeriod>('evening');
  const [accentColor, setAccentColor] = useState('#F59E0B');
  const [bgColor, setBgColor] = useState('#120E0B');
  const [heroShadow, setHeroShadow] = useState('#B45309');
  const [isBlocked, setIsBlocked] = useState(false);
  const [sortOrder, setSortOrder] = useState(defaultSortOrder);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editingTheme) {
      setName(editingTheme.name);
      setHindiTitle(editingTheme.hindiTitle);
      setSlug(editingTheme.slug);
      setTopKicker(editingTheme.topKicker);
      setSubKicker(editingTheme.subKicker);
      setDescription(editingTheme.description);
      setSfxKind(editingTheme.sfxKind);
      setSfxEnglishLabel(editingTheme.sfxEnglishLabel);
      setSfxHindiLabel(editingTheme.sfxHindiLabel);
      setMoods(editingTheme.moods.length > 0 ? editingTheme.moods : ['chill']);
      setBestTimePeriod(editingTheme.bestTimePeriod);
      setAccentColor(editingTheme.accentColor);
      setBgColor(editingTheme.bgColor);
      setHeroShadow(editingTheme.heroShadow);
      setIsBlocked(editingTheme.isBlocked);
      setSortOrder(editingTheme.sortOrder);
    } else {
      setName('');
      setHindiTitle('');
      setSlug('');
      setTopKicker('');
      setSubKicker('');
      setDescription('');
      setSfxKind('horn');
      setSfxEnglishLabel('Station SFX');
      setSfxHindiLabel('साउंड इफेक्ट');
      setMoods(['chill', 'nostalgia']);
      setBestTimePeriod('evening');
      setAccentColor('#F59E0B');
      setBgColor('#120E0B');
      setHeroShadow('#B45309');
      setIsBlocked(false);
      setSortOrder(defaultSortOrder);
    }
  }, [open, editingTheme, defaultSortOrder]);

  const sfxOptions: Array<ModernSelectOption<SfxKind>> = useMemo(
    () => VALID_SFX_KINDS.map((kind) => ({ value: kind, label: SFX_LABELS[kind] })),
    [],
  );

  const timePeriodOptions: Array<ModernSelectOption<TimePeriod>> = useMemo(
    () =>
      VALID_TIME_PERIODS.map((tp) => ({
        value: tp,
        label: TIME_PERIOD_LABELS[tp].label,
        sublabel: TIME_PERIOD_LABELS[tp].window,
      })),
    [],
  );

  if (!open) return null;

  const toggleMood = (mood: MoodTag) => {
    setMoods((prev) => {
      if (prev.includes(mood)) {
        return prev.length > 1 ? prev.filter((m) => m !== mood) : prev;
      }
      return [...prev, mood];
    });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await onSubmit(
        {
          id: editingTheme?.id,
          slug: slug || slugifyThemeId(name),
          name,
          hindiTitle: hindiTitle || name,
          topKicker,
          subKicker,
          description,
          sfxKind,
          sfxEnglishLabel,
          sfxHindiLabel,
          moods,
          bestTimePeriod,
          accentColor,
          bgColor,
          heroShadow,
          isBuiltIn: editingTheme?.isBuiltIn ?? false,
          isBlocked,
          sortOrder,
        },
        Boolean(editingTheme),
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save theme.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={editingTheme ? 'Edit theme' : 'Create new theme'}
    >
      <div className="w-full sm:max-w-2xl max-h-[92dvh] sm:max-h-[90dvh] flex flex-col rounded-t-3xl sm:rounded-2xl border-t sm:border border-white/14 bg-[#14110f] text-stone-100 overflow-hidden shadow-2xl">
        <div className="sm:hidden pt-2.5 flex justify-center shrink-0">
          <div className="w-10 h-1 rounded-full bg-white/20" aria-hidden="true" />
        </div>

        <div className="shrink-0 flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 sm:py-4 border-b border-white/10 bg-[#14110f]">
          <div className="min-w-0">
            <h2 className="text-base font-bold text-white truncate">
              {editingTheme ? `Edit Theme — ${editingTheme.name}` : 'Create New Station Theme'}
            </h2>
            <p className="text-xs text-stone-400 truncate">
              Changes sync live to Firestore for all Soniclet listeners.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl text-stone-400 hover:text-white hover:bg-white/5 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 overscroll-contain">
          {error && (
            <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="space-y-1.5 text-xs">
              <span className="text-stone-300 font-medium">English Name *</span>
              <input
                type="text"
                required
                maxLength={80}
                value={name}
                onChange={(e) => {
                  const val = e.target.value;
                  setName(val);
                  if (!editingTheme) setSlug(slugifyThemeId(val));
                }}
                placeholder="e.g. Chai Tapri"
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/12 text-sm text-white focus:outline-none focus:border-amber-500"
              />
            </label>

            <label className="space-y-1.5 text-xs">
              <span className="text-stone-300 font-medium">Hindi Title *</span>
              <input
                type="text"
                required
                maxLength={80}
                value={hindiTitle}
                onChange={(e) => setHindiTitle(e.target.value)}
                placeholder="e.g. चाय टपरी"
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/12 text-sm text-white font-hindi focus:outline-none focus:border-amber-500"
              />
            </label>

            <label className="space-y-1.5 text-xs">
              <span className="text-stone-300 font-medium">URL Slug *</span>
              <input
                type="text"
                required
                maxLength={64}
                disabled={Boolean(editingTheme)}
                value={slug}
                onChange={(e) => setSlug(slugifyThemeId(e.target.value))}
                placeholder="chai-tapri"
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/12 text-sm font-mono-tabular text-white disabled:opacity-50 focus:outline-none focus:border-amber-500"
              />
            </label>

            <label className="space-y-1.5 text-xs">
              <span className="text-stone-300 font-medium">Subtitle / Vibe</span>
              <input
                type="text"
                maxLength={120}
                value={subKicker}
                onChange={(e) => setSubKicker(e.target.value)}
                placeholder="Cutting Chai & Evening Classics"
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/12 text-sm text-white focus:outline-none focus:border-amber-500"
              />
            </label>
          </div>

          <label className="block space-y-1.5 text-xs">
            <span className="text-stone-300 font-medium">Description</span>
            <textarea
              rows={2}
              maxLength={300}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short station description for the catalog..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/12 text-sm text-white focus:outline-none focus:border-amber-500"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5 text-xs">
              <span className="text-stone-300 font-medium block">SFX Sound</span>
              <ModernSelect
                value={sfxKind}
                options={sfxOptions}
                onChange={setSfxKind}
                ariaLabel="SFX Sound"
                sheetTitle="Select Ambient SFX"
                icon={<Volume2 className="w-4 h-4" />}
              />
            </div>

            <label className="space-y-1.5 text-xs">
              <span className="text-stone-300 font-medium">SFX Label (EN)</span>
              <input
                type="text"
                required
                maxLength={60}
                value={sfxEnglishLabel}
                onChange={(e) => setSfxEnglishLabel(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/12 text-sm text-white focus:outline-none focus:border-amber-500"
              />
            </label>

            <label className="space-y-1.5 text-xs">
              <span className="text-stone-300 font-medium">SFX Label (HI)</span>
              <input
                type="text"
                required
                maxLength={60}
                value={sfxHindiLabel}
                onChange={(e) => setSfxHindiLabel(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/12 text-sm text-white font-hindi focus:outline-none focus:border-amber-500"
              />
            </label>
          </div>

          <div className="space-y-2">
            <span className="text-xs text-stone-300 font-medium block">
              Theme Moods (select at least 1)
            </span>
            <div className="flex flex-wrap gap-2">
              {VALID_MOODS.map((mood) => {
                const active = moods.includes(mood);
                return (
                  <button
                    key={mood}
                    type="button"
                    onClick={() => toggleMood(mood)}
                    className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                      active
                        ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                        : 'bg-white/[0.03] border-white/10 text-stone-400 hover:text-white'
                    }`}
                  >
                    {MOOD_LABELS[mood].label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            <label className="space-y-1.5 text-xs">
              <span className="text-stone-300 font-medium">Accent Color</span>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={accentColor}
                  onChange={(e) => setAccentColor(e.target.value.toUpperCase())}
                  className="w-10 h-10 rounded-lg border border-white/15 bg-transparent cursor-pointer shrink-0"
                />
                <input
                  type="text"
                  value={accentColor}
                  onChange={(e) => setAccentColor(e.target.value)}
                  maxLength={7}
                  className="w-full min-h-[40px] px-2.5 py-2 rounded-xl bg-white/[0.04] border border-white/12 text-xs font-mono-tabular text-white"
                />
              </div>
            </label>

            <label className="space-y-1.5 text-xs">
              <span className="text-stone-300 font-medium">Canvas BG</span>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={bgColor}
                  onChange={(e) => setBgColor(e.target.value.toUpperCase())}
                  className="w-10 h-10 rounded-lg border border-white/15 bg-transparent cursor-pointer shrink-0"
                />
                <input
                  type="text"
                  value={bgColor}
                  onChange={(e) => setBgColor(e.target.value)}
                  maxLength={7}
                  className="w-full min-h-[40px] px-2.5 py-2 rounded-xl bg-white/[0.04] border border-white/12 text-xs font-mono-tabular text-white"
                />
              </div>
            </label>

            <label className="space-y-1.5 text-xs">
              <span className="text-stone-300 font-medium">Title Shadow</span>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={heroShadow}
                  onChange={(e) => setHeroShadow(e.target.value.toUpperCase())}
                  className="w-10 h-10 rounded-lg border border-white/15 bg-transparent cursor-pointer shrink-0"
                />
                <input
                  type="text"
                  value={heroShadow}
                  onChange={(e) => setHeroShadow(e.target.value)}
                  maxLength={7}
                  className="w-full min-h-[40px] px-2.5 py-2 rounded-xl bg-white/[0.04] border border-white/12 text-xs font-mono-tabular text-white"
                />
              </div>
            </label>

            <div className="space-y-1.5 text-xs col-span-2 sm:col-span-1">
              <span className="text-stone-300 font-medium block">Best Time</span>
              <ModernSelect
                value={bestTimePeriod}
                options={timePeriodOptions}
                onChange={setBestTimePeriod}
                ariaLabel="Best Time Period"
                sheetTitle="Select Best Time"
                icon={<Clock className="w-3.5 h-3.5" />}
                compact
                align="right"
              />
            </div>
          </div>

          <div
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-3 border-t border-white/10"
            style={{ paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))' }}
          >
            <label className="inline-flex items-center gap-2.5 text-xs text-stone-300 cursor-pointer min-h-[40px]">
              <input
                type="checkbox"
                checked={isBlocked}
                onChange={(e) => setIsBlocked(e.target.checked)}
                className="w-4 h-4 accent-rose-500 rounded"
              />
              <span>Block theme (hide immediately from public radio)</span>
            </label>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 sm:flex-none min-h-[44px] px-4 py-2 rounded-xl border border-white/12 text-xs font-medium text-stone-300 hover:bg-white/5 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex-1 sm:flex-none min-h-[44px] px-5 py-2 rounded-xl bg-amber-500 text-stone-950 text-xs font-semibold hover:bg-amber-400 transition-colors cursor-pointer disabled:opacity-50"
              >
                {saving ? 'Saving...' : editingTheme ? 'Save Theme Changes' : 'Create Theme'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
