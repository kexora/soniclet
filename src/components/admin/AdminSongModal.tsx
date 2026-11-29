import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Globe2, Layers, Music2, X } from 'lucide-react';
import { MOOD_LABELS } from '../../data/themes';
import { formatFirestoreActionError } from '../../firebase/catalogService';
import type { FirestoreSongDoc, FirestoreThemeDoc, SongFormInput } from '../../types/firebase';
import type { MoodTag } from '../../types/radio';
import {
  COMMON_LANGUAGES,
  extractYouTubeVideoId,
  parseDurationInput,
  VALID_MOODS,
} from '../../utils/firebaseCatalog';
import { ModernSelect, type ModernSelectOption } from './ModernSelect';

interface AdminSongModalProps {
  open: boolean;
  editingSong: FirestoreSongDoc | null;
  themes: FirestoreThemeDoc[];
  defaultThemeId: string;
  defaultSortOrder: number;
  onClose: () => void;
  onSubmit: (input: SongFormInput, isEdit: boolean) => Promise<void>;
}

export function AdminSongModal({
  open,
  editingSong,
  themes,
  defaultThemeId,
  defaultSortOrder,
  onClose,
  onSubmit,
}: AdminSongModalProps) {
  const [themeId, setThemeId] = useState(defaultThemeId);
  const [urlOrId, setUrlOrId] = useState('');
  const [title, setTitle] = useState('');
  const [artist, setArtist] = useState('');
  const [language, setLanguage] = useState('Hindi');
  const [customLanguage, setCustomLanguage] = useState('');
  const [moods, setMoods] = useState<MoodTag[]>(['relaxed']);
  const [durationLabel, setDurationLabel] = useState('3:45');
  const [isBlocked, setIsBlocked] = useState(false);
  const [sortOrder, setSortOrder] = useState(defaultSortOrder);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editingSong) {
      setThemeId(editingSong.themeId);
      setUrlOrId(editingSong.videoId);
      setTitle(editingSong.title);
      setArtist(editingSong.artist);
      if (COMMON_LANGUAGES.includes(editingSong.language)) {
        setLanguage(editingSong.language);
        setCustomLanguage('');
      } else {
        setLanguage('__custom__');
        setCustomLanguage(editingSong.language);
      }
      setMoods(editingSong.moods.length > 0 ? editingSong.moods : ['relaxed']);
      setDurationLabel(editingSong.durationLabel || '3:45');
      setIsBlocked(editingSong.isBlocked);
      setSortOrder(editingSong.sortOrder);
    } else {
      const initialTheme = themes.find((t) => t.id === defaultThemeId) ?? themes[0];
      setThemeId(initialTheme?.id ?? '');
      setUrlOrId('');
      setTitle('');
      setArtist('');
      setLanguage('Hindi');
      setCustomLanguage('');
      setMoods(initialTheme?.moods?.length ? [initialTheme.moods[0]] : ['relaxed']);
      setDurationLabel('3:45');
      setIsBlocked(false);
      setSortOrder(defaultSortOrder);
    }
  }, [open, editingSong, themes, defaultThemeId, defaultSortOrder]);

  const themeOptions: Array<ModernSelectOption<string>> = useMemo(
    () =>
      themes.map((t) => ({
        value: t.id,
        label: t.name,
        sublabel: t.hindiTitle,
        badge: t.isBlocked ? 'Blocked' : undefined,
        accentColor: t.accentColor,
      })),
    [themes],
  );

  const languageOptions: Array<ModernSelectOption<string>> = useMemo(
    () => [
      ...COMMON_LANGUAGES.map((lang) => ({ value: lang, label: lang })),
      { value: '__custom__', label: 'Other / Custom...' },
    ],
    [],
  );

  if (!open) return null;

  const extractedVideoId = extractYouTubeVideoId(urlOrId);
  const effectiveLanguage = language === '__custom__' ? customLanguage.trim() : language;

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
    if (!extractedVideoId) {
      setError('Please enter a valid YouTube URL or 11-character Video ID.');
      return;
    }
    if (!themeId) {
      setError('Please select a theme first (sync default themes if none exist yet).');
      return;
    }
    if (!effectiveLanguage || effectiveLanguage.length < 2) {
      setError('Please specify a valid song language.');
      return;
    }

    const parsedDur = parseDurationInput(durationLabel);
    setSaving(true);
    try {
      await onSubmit(
        {
          id: editingSong?.id,
          themeId,
          videoId: extractedVideoId,
          title,
          artist,
          language: effectiveLanguage,
          moods,
          durationSec: parsedDur.durationSec,
          durationLabel: parsedDur.durationLabel,
          thumbnail: `https://i.ytimg.com/vi/${extractedVideoId}/hqdefault.jpg`,
          isBlocked,
          sortOrder,
        },
        Boolean(editingSong),
      );
      onClose();
    } catch (err) {
      setError(formatFirestoreActionError(err, 'Failed to save song.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={editingSong ? 'Edit song' : 'Add new song'}
    >
      <div className="w-full sm:max-w-2xl max-h-[92dvh] sm:max-h-[90dvh] flex flex-col rounded-t-3xl sm:rounded-2xl border-t sm:border border-white/14 bg-[#14110f] text-stone-100 overflow-hidden shadow-2xl">
        <div className="sm:hidden pt-2.5 flex justify-center shrink-0">
          <div className="w-10 h-1 rounded-full bg-white/20" aria-hidden="true" />
        </div>

        <div className="shrink-0 flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 sm:py-4 border-b border-white/10 bg-[#14110f]">
          <div className="min-w-0">
            <h2 className="text-base font-bold text-white truncate">
              {editingSong ? 'Edit Song Metadata' : 'Add Song to Firebase Catalog'}
            </h2>
            <p className="text-xs text-stone-400 truncate">
              Assign station theme, language, and moods for instant live playback.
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

          {/* YouTube URL / Video ID with live preview */}
          <div className="flex flex-col sm:flex-row gap-3.5 items-start">
            <div className="w-full sm:w-28 h-28 sm:h-16 rounded-xl overflow-hidden border border-white/10 bg-stone-900 shrink-0 flex items-center justify-center">
              {extractedVideoId ? (
                <img
                  src={`https://i.ytimg.com/vi/${extractedVideoId}/hqdefault.jpg`}
                  alt="YouTube thumbnail preview"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <Music2 className="w-5 h-5 text-stone-500" aria-hidden="true" />
              )}
            </div>

            <label className="flex-1 w-full space-y-1.5 text-xs">
              <span className="text-stone-300 font-medium">YouTube URL or Video ID *</span>
              <input
                type="text"
                required
                value={urlOrId}
                onChange={(e) => setUrlOrId(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=... or 11-char ID"
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/12 text-sm font-mono-tabular text-white focus:outline-none focus:border-amber-500"
              />
              {extractedVideoId && (
                <span className="block text-[11px] text-emerald-400 font-mono-tabular">
                  Detected Video ID: {extractedVideoId}
                </span>
              )}
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="space-y-1.5 text-xs">
              <span className="text-stone-300 font-medium">Song Title *</span>
              <input
                type="text"
                required
                maxLength={180}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Kesariya"
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/12 text-sm text-white focus:outline-none focus:border-amber-500"
              />
            </label>

            <label className="space-y-1.5 text-xs">
              <span className="text-stone-300 font-medium">Artist / Credits *</span>
              <input
                type="text"
                required
                maxLength={120}
                value={artist}
                onChange={(e) => setArtist(e.target.value)}
                placeholder="e.g. Arijit Singh"
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/12 text-sm text-white focus:outline-none focus:border-amber-500"
              />
            </label>

            <div className="space-y-1.5 text-xs">
              <span className="text-stone-300 font-medium block">Station Theme *</span>
              <ModernSelect
                value={themeId}
                options={themeOptions}
                onChange={setThemeId}
                ariaLabel="Station Theme"
                sheetTitle="Select Station Theme"
                placeholder="Choose theme..."
                icon={<Layers className="w-4 h-4" />}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5 text-xs">
                <span className="text-stone-300 font-medium block">Language *</span>
                <ModernSelect
                  value={language}
                  options={languageOptions}
                  onChange={setLanguage}
                  ariaLabel="Song Language"
                  sheetTitle="Select Language"
                  icon={<Globe2 className="w-4 h-4" />}
                />
              </div>

              <label className="space-y-1.5 text-xs">
                <span className="text-stone-300 font-medium">Duration (mm:ss)</span>
                <input
                  type="text"
                  maxLength={16}
                  value={durationLabel}
                  onChange={(e) => setDurationLabel(e.target.value)}
                  placeholder="4:14"
                  className="w-full min-h-[44px] px-3 py-2.5 rounded-xl bg-white/[0.04] border border-white/12 text-sm font-mono-tabular text-white focus:outline-none focus:border-amber-500"
                />
              </label>
            </div>
          </div>

          {language === '__custom__' && (
            <label className="block space-y-1.5 text-xs">
              <span className="text-stone-300 font-medium">Custom Language Name *</span>
              <input
                type="text"
                required
                maxLength={40}
                value={customLanguage}
                onChange={(e) => setCustomLanguage(e.target.value)}
                placeholder="e.g. Gujarati, Rajasthani, Bengali"
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/12 text-sm text-white focus:outline-none focus:border-amber-500"
              />
            </label>
          )}

          <div className="space-y-2">
            <span className="text-xs text-stone-300 font-medium block">
              Mood Tags (controls dynamic mood filter)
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
              <span>Block song (hide from all public listeners)</span>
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
                {saving ? 'Saving...' : editingSong ? 'Save Song Changes' : 'Add Song'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
