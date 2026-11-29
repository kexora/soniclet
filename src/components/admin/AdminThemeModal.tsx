import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Film,
  Image as ImageIcon,
  Layers,
  Search,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import { MOOD_LABELS, TIME_PERIOD_LABELS } from '../../data/themes';
import { formatFirestoreActionError } from '../../firebase/catalogService';
import type { FirestoreThemeDoc, ThemeFormInput } from '../../types/firebase';
import type { ArtworkMode, MoodTag, SfxKind, TimePeriod } from '../../types/radio';
import {
  slugifyThemeId,
  VALID_MOODS,
  VALID_SFX_KINDS,
  VALID_TIME_PERIODS,
} from '../../utils/firebaseCatalog';
import {
  ProceduralSvgArtwork,
  searchSvgArtworks,
  SVG_ARTWORK_CATALOG,
  SVG_ARTWORK_CATEGORIES,
  type SvgArtworkCategory,
} from '../../utils/svgArtworkLibrary';
import {
  getSvgIconEntry,
  searchSvgIcons,
  SVG_ICON_CATALOG,
  SVG_ICON_CATEGORIES,
  type SvgIconCategory,
} from '../../utils/svgIconLibrary';
import { ThemeIcon } from '../ThemeIcon';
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

const ICONS_PER_PAGE = 24;
const ARTWORKS_PER_PAGE = 9;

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
  const [moods, setMoods] = useState<MoodTag[]>(['happy']);
  const [bestTimePeriod, setBestTimePeriod] = useState<TimePeriod>('evening');
  const [accentColor, setAccentColor] = useState('#F59E0B');
  const [bgColor, setBgColor] = useState('#120E0B');
  const [heroShadow, setHeroShadow] = useState('#B45309');
  const [isBlocked, setIsBlocked] = useState(false);
  const [sortOrder, setSortOrder] = useState(defaultSortOrder);

  // 1,000+ SVG Theme Logo Picker state
  const [iconId, setIconId] = useState('');
  const [iconPickerOpen, setIconPickerOpen] = useState(false);
  const [iconSearch, setIconSearch] = useState('');
  const [iconCategory, setIconCategory] = useState<SvgIconCategory>('All');
  const [iconPage, setIconPage] = useState(0);

  // 1,000+ SVG Artwork + Custom Image / Video Background state
  const [artworkMode, setArtworkMode] = useState<ArtworkMode>('default');
  const [artworkPresetId, setArtworkPresetId] = useState('art-0001');
  const [artworkUrl, setArtworkUrl] = useState('');
  const [artworkSearch, setArtworkSearch] = useState('');
  const [artworkCategory, setArtworkCategory] = useState<SvgArtworkCategory>('All');
  const [artworkPage, setArtworkPage] = useState(0);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setIconPickerOpen(false);
    setIconSearch('');
    setIconCategory('All');
    setIconPage(0);
    setArtworkSearch('');
    setArtworkCategory('All');
    setArtworkPage(0);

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
      setMoods(editingTheme.moods.length > 0 ? editingTheme.moods : ['happy']);
      setBestTimePeriod(editingTheme.bestTimePeriod);
      setAccentColor(editingTheme.accentColor);
      setBgColor(editingTheme.bgColor);
      setHeroShadow(editingTheme.heroShadow);
      setIsBlocked(editingTheme.isBlocked);
      setSortOrder(editingTheme.sortOrder);
      setIconId(editingTheme.iconId ?? '');
      setArtworkMode(editingTheme.artworkMode ?? 'default');
      setArtworkPresetId(editingTheme.artworkPresetId || 'art-0001');
      setArtworkUrl(editingTheme.artworkUrl ?? '');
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
      setMoods(['happy', 'romantic']);
      setBestTimePeriod('evening');
      setAccentColor('#F59E0B');
      setBgColor('#120E0B');
      setHeroShadow('#B45309');
      setIsBlocked(false);
      setSortOrder(defaultSortOrder);
      setIconId('svg-0001');
      setArtworkMode('svg');
      setArtworkPresetId('art-0001');
      setArtworkUrl('');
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

  const filteredIcons = useMemo(
    () => searchSvgIcons(iconSearch, iconCategory),
    [iconSearch, iconCategory],
  );
  const iconTotalPages = Math.max(1, Math.ceil(filteredIcons.length / ICONS_PER_PAGE));
  const safeIconPage = Math.min(iconPage, iconTotalPages - 1);
  const visibleIcons = useMemo(
    () =>
      filteredIcons.slice(
        safeIconPage * ICONS_PER_PAGE,
        safeIconPage * ICONS_PER_PAGE + ICONS_PER_PAGE,
      ),
    [filteredIcons, safeIconPage],
  );

  const filteredArtworks = useMemo(
    () => searchSvgArtworks(artworkSearch, artworkCategory),
    [artworkSearch, artworkCategory],
  );
  const artworkTotalPages = Math.max(1, Math.ceil(filteredArtworks.length / ARTWORKS_PER_PAGE));
  const safeArtworkPage = Math.min(artworkPage, artworkTotalPages - 1);
  const visibleArtworks = useMemo(
    () =>
      filteredArtworks.slice(
        safeArtworkPage * ARTWORKS_PER_PAGE,
        safeArtworkPage * ARTWORKS_PER_PAGE + ARTWORKS_PER_PAGE,
      ),
    [filteredArtworks, safeArtworkPage],
  );

  const selectedIconEntry = getSvgIconEntry(iconId);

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

    if ((artworkMode === 'image' || artworkMode === 'video') && !/^https:\/\/.+$/i.test(artworkUrl.trim())) {
      setError('Please enter a valid https:// URL for your custom background image or video.');
      return;
    }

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
          iconId,
          artworkMode,
          artworkPresetId: artworkMode === 'svg' ? artworkPresetId : '',
          artworkUrl: artworkMode === 'image' || artworkMode === 'video' ? artworkUrl.trim() : '',
        },
        Boolean(editingTheme),
      );
      onClose();
    } catch (err) {
      setError(formatFirestoreActionError(err, 'Failed to save theme.'));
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
      <div className="w-full sm:max-w-3xl max-h-[92dvh] sm:max-h-[90dvh] flex flex-col rounded-t-3xl sm:rounded-2xl border-t sm:border border-white/14 bg-[#14110f] text-stone-100 overflow-hidden shadow-2xl">
        <div className="sm:hidden pt-2.5 flex justify-center shrink-0">
          <div className="w-10 h-1 rounded-full bg-white/20" aria-hidden="true" />
        </div>

        <div className="shrink-0 flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 sm:py-4 border-b border-white/10 bg-[#14110f]">
          <div className="min-w-0">
            <h2 className="text-base font-bold text-white truncate">
              {editingTheme ? `Edit Theme — ${editingTheme.name}` : 'Create New Station Theme'}
            </h2>
            <p className="text-xs text-stone-400 truncate">
              Customize name, moods, 1,000+ SVG dropdown logos &amp; background SVG / image / video.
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

          {/* Core Identity */}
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

          {/* 1,000+ SVG Theme Dropdown Logo Picker */}
          <div className="rounded-2xl border border-white/10 bg-white/[0.025] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className="w-10 h-10 rounded-xl border flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: `${accentColor}1E`,
                    borderColor: `${accentColor}55`,
                    color: accentColor,
                  }}
                >
                  <ThemeIcon
                    themeId={slug || editingTheme?.id || 'custom'}
                    iconId={iconId}
                    className="w-5 h-5"
                  />
                </span>
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-white flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
                    <span>Dropdown Logo Icon ({SVG_ICON_CATALOG.length.toLocaleString()}+ SVGs)</span>
                  </div>
                  <div className="text-[11px] text-stone-400 truncate">
                    {selectedIconEntry ? `${selectedIconEntry.name} (${selectedIconEntry.id})` : 'Auto / Default Station Icon'}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIconPickerOpen((prev) => !prev)}
                data-testid="toggle-icon-library-btn"
                className="min-h-[36px] px-3 py-1.5 rounded-xl border border-amber-500/40 bg-amber-500/12 text-amber-300 text-xs font-medium hover:bg-amber-500/20 transition-colors cursor-pointer"
              >
                {iconPickerOpen ? 'Hide Logo Library' : 'Choose Logo SVG'}
              </button>
            </div>

            {iconPickerOpen && (
              <div className="pt-2 border-t border-white/10 space-y-3" data-testid="svg-icon-picker">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-stone-500 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                  <input
                    type="search"
                    value={iconSearch}
                    onChange={(e) => {
                      setIconSearch(e.target.value);
                      setIconPage(0);
                    }}
                    placeholder="Search 1,000+ icons (vinyl, chai, dholak, bus, moon, neon, rain...)"
                    className="w-full min-h-[38px] pl-9 pr-3 py-1.5 rounded-xl bg-black/40 border border-white/12 text-xs text-white placeholder:text-stone-500 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {SVG_ICON_CATEGORIES.map((cat) => {
                    const active = iconCategory === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => {
                          setIconCategory(cat);
                          setIconPage(0);
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer ${
                          active
                            ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                            : 'bg-white/[0.03] border-white/10 text-stone-400 hover:text-white'
                        }`}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-6 sm:grid-cols-8 gap-1.5">
                  {visibleIcons.map((entry) => {
                    const selected = iconId === entry.id;
                    return (
                      <button
                        key={entry.id}
                        type="button"
                        title={entry.name}
                        onClick={() => setIconId(entry.id)}
                        className={`h-10 rounded-xl border flex items-center justify-center transition-all cursor-pointer ${
                          selected
                            ? 'border-amber-400 bg-amber-500/20 scale-105'
                            : 'border-white/10 bg-black/35 hover:bg-white/[0.08]'
                        }`}
                        style={{ color: selected ? accentColor : '#E7E5E4' }}
                      >
                        <ThemeIcon
                          themeId={entry.builtInKey ?? 'custom'}
                          iconId={entry.id}
                          className="w-4 h-4"
                        />
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between text-[11px] text-stone-400 pt-1">
                  <span>
                    Showing {filteredIcons.length === 0 ? 0 : safeIconPage * ICONS_PER_PAGE + 1}–
                    {Math.min((safeIconPage + 1) * ICONS_PER_PAGE, filteredIcons.length)} of{' '}
                    {filteredIcons.length.toLocaleString()} SVG icons
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={safeIconPage <= 0}
                      onClick={() => setIconPage((p) => Math.max(0, p - 1))}
                      className="p-1.5 rounded-lg border border-white/12 disabled:opacity-35 hover:bg-white/5 cursor-pointer"
                      aria-label="Previous icon page"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <span className="font-mono-tabular px-1.5">
                      {safeIconPage + 1} / {iconTotalPages}
                    </span>
                    <button
                      type="button"
                      disabled={safeIconPage >= iconTotalPages - 1}
                      onClick={() => setIconPage((p) => Math.min(iconTotalPages - 1, p + 1))}
                      className="p-1.5 rounded-lg border border-white/12 disabled:opacity-35 hover:bg-white/5 cursor-pointer"
                      aria-label="Next icon page"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Background Artwork Studio: Default | 1,000+ SVG Scenes | Custom Image URL | Custom Video URL */}
          <div className="rounded-2xl border border-white/10 bg-white/[0.025] p-4 space-y-3.5" data-testid="artwork-studio">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-semibold text-white flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                <span>Background Artwork ({SVG_ARTWORK_CATALOG.length.toLocaleString()}+ SVGs, Image or Video)</span>
              </div>
            </div>

            {/* Artwork Mode Selector */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(
                [
                  { id: 'default', label: 'Built-in Default', icon: Sparkles },
                  { id: 'svg', label: '1,000+ SVG Scenes', icon: Layers },
                  { id: 'image', label: 'Image URL', icon: ImageIcon },
                  { id: 'video', label: 'Video URL', icon: Film },
                ] as const
              ).map((tab) => {
                const TabIcon = tab.icon;
                const active = artworkMode === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setArtworkMode(tab.id)}
                    className={`min-h-[38px] px-2.5 py-2 rounded-xl border text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                      active
                        ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                        : 'bg-black/30 border-white/10 text-stone-400 hover:text-white'
                    }`}
                  >
                    <TabIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {artworkMode === 'svg' && (
              <div className="space-y-3 pt-1">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-stone-500 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                  <input
                    type="search"
                    value={artworkSearch}
                    onChange={(e) => {
                      setArtworkSearch(e.target.value);
                      setArtworkPage(0);
                    }}
                    placeholder="Search 1,000+ SVG artworks (highway, neon, rain, vinyl, chai, mandala...)"
                    className="w-full min-h-[38px] pl-9 pr-3 py-1.5 rounded-xl bg-black/40 border border-white/12 text-xs text-white placeholder:text-stone-500 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {SVG_ARTWORK_CATEGORIES.map((cat) => {
                    const active = artworkCategory === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => {
                          setArtworkCategory(cat);
                          setArtworkPage(0);
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer ${
                          active
                            ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                            : 'bg-white/[0.03] border-white/10 text-stone-400 hover:text-white'
                        }`}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {visibleArtworks.map((art) => {
                    const selected = artworkPresetId === art.id;
                    return (
                      <button
                        key={art.id}
                        type="button"
                        onClick={() => setArtworkPresetId(art.id)}
                        className={`group rounded-xl overflow-hidden border text-left transition-all cursor-pointer ${
                          selected
                            ? 'border-amber-400 ring-2 ring-amber-400/40'
                            : 'border-white/12 hover:border-white/30'
                        }`}
                      >
                        <div className="aspect-[16/9] w-full overflow-hidden bg-black">
                          <ProceduralSvgArtwork
                            presetId={art.id}
                            accent={accentColor}
                            isPlaying={false}
                          />
                        </div>
                        <div className="px-2 py-1 bg-black/70 text-[10px] text-stone-300 truncate">
                          {art.name}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between text-[11px] text-stone-400">
                  <span>
                    Selected: <strong className="text-amber-300 font-mono-tabular">{artworkPresetId}</strong> ·{' '}
                    {filteredArtworks.length.toLocaleString()} scenes
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={safeArtworkPage <= 0}
                      onClick={() => setArtworkPage((p) => Math.max(0, p - 1))}
                      className="p-1.5 rounded-lg border border-white/12 disabled:opacity-35 hover:bg-white/5 cursor-pointer"
                      aria-label="Previous artwork page"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <span className="font-mono-tabular px-1.5">
                      {safeArtworkPage + 1} / {artworkTotalPages}
                    </span>
                    <button
                      type="button"
                      disabled={safeArtworkPage >= artworkTotalPages - 1}
                      onClick={() => setArtworkPage((p) => Math.min(artworkTotalPages - 1, p + 1))}
                      className="p-1.5 rounded-lg border border-white/12 disabled:opacity-35 hover:bg-white/5 cursor-pointer"
                      aria-label="Next artwork page"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            )}

            {(artworkMode === 'image' || artworkMode === 'video') && (
              <div className="space-y-3 pt-1">
                <label className="block space-y-1.5 text-xs">
                  <span className="text-stone-300 font-medium">
                    {artworkMode === 'image'
                      ? 'Direct HTTPS Image URL (JPG / PNG / WebP) *'
                      : 'Direct HTTPS Video URL (MP4 / WebM — muted auto-loop) *'}
                  </span>
                  <input
                    type="url"
                    required
                    maxLength={600}
                    value={artworkUrl}
                    onChange={(e) => setArtworkUrl(e.target.value)}
                    placeholder={
                      artworkMode === 'image'
                        ? 'https://images.unsplash.com/photo-...'
                        : 'https://cdn.example.com/rainy-night-loop.mp4'
                    }
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-black/40 border border-white/12 text-xs font-mono-tabular text-white focus:outline-none focus:border-amber-500"
                  />
                </label>

                {/^https:\/\/.+$/i.test(artworkUrl.trim()) && (
                  <div className="relative aspect-[16/9] max-h-44 w-full rounded-xl overflow-hidden border border-white/12 bg-black">
                    {artworkMode === 'image' ? (
                      <img
                        src={artworkUrl.trim()}
                        alt="Background preview"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <video
                        src={artworkUrl.trim()}
                        autoPlay
                        loop
                        muted
                        playsInline
                        className="w-full h-full object-cover"
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/30 to-black/75 flex items-center justify-center">
                      <span className="text-xs font-display font-bold tracking-wider uppercase text-white/90">
                        {name || 'Live Stage Preview'}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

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
              Theme Moods (only these moods will appear in this theme&apos;s Mood dropdown)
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
