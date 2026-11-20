import { useEffect, useState } from 'react';
import { CheckCircle2, ExternalLink, FolderOpen, Loader2, RotateCcw, ShieldCheck, Trash2, X } from 'lucide-react';
import { MOOD_LABELS } from '../data/themes';
import type {
  MoodTag,
  ThemeConfig,
  ThemePagePlaylistConfig,
  ThemePlaylistSlot,
  TrackItem,
} from '../types/radio';
import { buildPlaylistSlotKey, resolveThemeEffectivePlaylist, tagTrackForSlot } from '../utils/pagePlaylists';
import { extractPlaylistId } from '../utils/playlistParser';
import { acquireScrollLock } from '../utils/scrollLock';
import { ThemeIcon } from './ThemeIcon';

interface PlaylistManagerModalProps {
  open: boolean;
  activeTheme: ThemeConfig;
  pageConfig: ThemePagePlaylistConfig;
  hasApiKeyOnServer: boolean;
  onSaveSlot: (slot: ThemePlaylistSlot) => Promise<void>;
  onDeleteSlot: (slotKey: string) => Promise<void>;
  onResetPagePlaylists: () => Promise<void>;
  onClose: () => void;
}

const LANGUAGE_OPTIONS = [
  { value: 'all', label: 'All Languages (Auto)' },
  { value: 'Hindi', label: 'Hindi' },
  { value: 'Punjabi', label: 'Punjabi' },
  { value: 'Bhojpuri', label: 'Bhojpuri' },
  { value: 'Haryanvi', label: 'Haryanvi' },
  { value: 'English', label: 'English' },
  { value: 'Tamil', label: 'Tamil' },
  { value: 'Telugu', label: 'Telugu' },
  { value: 'Marathi', label: 'Marathi' },
];

export function PlaylistManagerModal({
  open,
  activeTheme,
  pageConfig,
  hasApiKeyOnServer,
  onSaveSlot,
  onDeleteSlot,
  onResetPagePlaylists,
  onClose,
}: PlaylistManagerModalProps) {
  const [activeTab, setActiveTab] = useState<'playlists' | 'checklist'>('playlists');
  const [slotLanguage, setSlotLanguage] = useState<string>('Hindi');
  const [slotMood, setSlotMood] = useState<MoodTag | 'all'>(activeTheme.moods[0] ?? 'all');
  const [urlInput, setUrlInput] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    setSlotLanguage(activeTheme.playlistBuckets?.[0]?.language ?? 'Hindi');
    setSlotMood(activeTheme.moods[0] ?? 'all');
    setUrlInput('');
    setErrorMsg(null);
    setSuccessMsg(null);
  }, [activeTheme]);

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

  const selectedSlotKey = buildPlaylistSlotKey(slotLanguage, slotMood);
  const existingCustomSlot = pageConfig.slots[selectedSlotKey];
  const matchingBucket = (activeTheme.playlistBuckets ?? []).find(
    (b) => buildPlaylistSlotKey(b.language, b.mood) === selectedSlotKey,
  );
  const effectiveUrlValue =
    urlInput ||
    existingCustomSlot?.playlistUrl ||
    matchingBucket?.playlistUrl ||
    activeTheme.defaultPlaylistUrl;

  const resolved = resolveThemeEffectivePlaylist(activeTheme, pageConfig);

  async function handleFetchAndSave(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const trimmed = effectiveUrlValue.trim();
    if (!trimmed) {
      setErrorMsg('Please paste a YouTube Music or YouTube playlist URL.');
      return;
    }

    if (!extractPlaylistId(trimmed)) {
      setErrorMsg('Invalid playlist link. Paste a YouTube / YT Music URL containing ?list=... or a valid playlist ID.');
      return;
    }

    setLoading(true);
    try {
      const langParam = slotLanguage !== 'all' ? `&language=${encodeURIComponent(slotLanguage)}` : '';
      const moodParam = slotMood !== 'all' ? `&mood=${encodeURIComponent(slotMood)}` : '';
      const res = await fetch(
        `/api/playlist?urlOrId=${encodeURIComponent(trimmed)}${langParam}${moodParam}`,
      );
      const data = (await res.json()) as {
        error?: string;
        playlistId?: string;
        playlistTitle?: string | null;
        source?: ThemePlaylistSlot['source'];
        tracks?: TrackItem[];
      };

      if (!res.ok || !data.tracks || data.tracks.length === 0 || !data.playlistId) {
        setErrorMsg(
          data.error ?? 'No playable tracks found. Ensure the playlist is Public or Unlisted.',
        );
        return;
      }

      const taggedTracks = data.tracks.map((t) =>
        tagTrackForSlot(t, slotLanguage, slotMood, activeTheme.moods),
      );

      const moodLabel = slotMood === 'all' ? 'All Vibes' : MOOD_LABELS[slotMood].label;
      const langLabel = slotLanguage === 'all' ? 'All Languages' : slotLanguage;

      await onSaveSlot({
        slotKey: selectedSlotKey,
        themeId: activeTheme.id,
        language: slotLanguage,
        mood: slotMood,
        playlistUrl: trimmed,
        playlistId: data.playlistId,
        playlistTitle: data.playlistTitle ?? `${activeTheme.name} · ${langLabel} · ${moodLabel}`,
        tracks: taggedTracks,
        lastSyncedAt: new Date().toISOString(),
        source: data.source ?? 'yt-html',
      });

      setUrlInput('');
      setSuccessMsg(
        `Saved ${taggedTracks.length} songs for ${activeTheme.name} [${langLabel} × ${moodLabel}].`,
      );
    } catch {
      setErrorMsg('Network error while fetching playlist. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="playlist-modal-title"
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
        {/* Dedicated Per-Page Header */}
        <div className="flex items-start justify-between gap-4 pb-3.5 border-b" style={{ borderColor: palette.border }}>
          <div className="flex items-start gap-3">
            <span
              className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border mt-0.5"
              style={{
                backgroundColor: `${palette.accent}1E`,
                borderColor: `${palette.accent}45`,
                color: palette.accent,
              }}
            >
              <ThemeIcon themeId={activeTheme.id} className="w-4 h-4" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 id="playlist-modal-title" className="text-lg sm:text-xl font-bold font-display">
                  {activeTheme.name} Playlist Manager
                </h2>
                <span
                  className="px-2 py-0.5 rounded-md text-[11px] font-mono-tabular border"
                  style={{
                    borderColor: palette.border,
                    backgroundColor: 'rgba(255,255,255,0.04)',
                    color: palette.accent,
                  }}
                >
                  /{activeTheme.slug}
                </span>
              </div>
              <p className="text-xs mt-0.5" style={{ color: palette.textMuted }}>
                Dedicated storage for {activeTheme.name} — har Language aur Mood ki playlist alag store hoti hai.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close playlist manager"
            className="p-1.5 rounded-lg cursor-pointer hover:bg-white/10"
            style={{ color: palette.textMuted }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="mt-4 flex items-center justify-between gap-2 border-b pb-3" style={{ borderColor: palette.border }}>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('playlists')}
              className="px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors"
              style={{
                backgroundColor: activeTab === 'playlists' ? palette.accent : 'transparent',
                color: activeTab === 'playlists' ? palette.accentText : palette.textMuted,
              }}
            >
              Language &amp; Mood Slots
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('checklist')}
              className="px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors"
              style={{
                backgroundColor: activeTab === 'checklist' ? palette.accent : 'transparent',
                color: activeTab === 'checklist' ? palette.accentText : palette.textMuted,
              }}
            >
              Zero-Ads Setup Guide
            </button>
          </div>
          {resolved.customSlots.length > 0 && activeTab === 'playlists' && (
            <button
              type="button"
              onClick={async () => {
                await onResetPagePlaylists();
                setSuccessMsg(`Reset ${activeTheme.name} custom slots to page defaults.`);
                setErrorMsg(null);
              }}
              className="inline-flex items-center gap-1 text-[11px] cursor-pointer hover:underline"
              style={{ color: palette.textMuted }}
            >
              <RotateCcw className="w-3 h-3" aria-hidden="true" />
              Reset page
            </button>
          )}
        </div>

        {activeTab === 'playlists' ? (
          <div className="mt-4 space-y-5">
            {/* Language x Mood Slot Editor */}
            <form onSubmit={handleFetchAndSave} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="page-slot-lang" className="block text-[11px] font-medium mb-1.5" style={{ color: palette.textMuted }}>
                    1. Select Language
                  </label>
                  <select
                    id="page-slot-lang"
                    value={slotLanguage}
                    onChange={(e) => {
                      setSlotLanguage(e.target.value);
                      setUrlInput('');
                      setErrorMsg(null);
                      setSuccessMsg(null);
                    }}
                    className="w-full rounded-lg border px-2.5 py-2 text-xs focus:outline-none"
                    style={{
                      backgroundColor: palette.surfaceElevated,
                      borderColor: palette.border,
                      color: palette.textPrimary,
                    }}
                  >
                    {LANGUAGE_OPTIONS.map((opt) => (
                      <option
                        key={opt.value}
                        value={opt.value}
                        style={{ backgroundColor: '#161413', color: '#F8FAFC' }}
                      >
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="page-slot-mood" className="block text-[11px] font-medium mb-1.5" style={{ color: palette.textMuted }}>
                    2. Select Mood
                  </label>
                  <select
                    id="page-slot-mood"
                    value={slotMood}
                    onChange={(e) => {
                      setSlotMood(e.target.value as MoodTag | 'all');
                      setUrlInput('');
                      setErrorMsg(null);
                      setSuccessMsg(null);
                    }}
                    className="w-full rounded-lg border px-2.5 py-2 text-xs focus:outline-none"
                    style={{
                      backgroundColor: palette.surfaceElevated,
                      borderColor: palette.border,
                      color: palette.textPrimary,
                    }}
                  >
                    <option value="all" style={{ backgroundColor: '#161413', color: '#F8FAFC' }}>
                      All Vibes (General {activeTheme.name})
                    </option>
                    {(Object.keys(MOOD_LABELS) as MoodTag[]).map((m) => (
                      <option
                        key={m}
                        value={m}
                        style={{ backgroundColor: '#161413', color: '#F8FAFC' }}
                      >
                        {MOOD_LABELS[m].label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="yt-playlist-url" className="block text-[11px] font-medium mb-1.5" style={{ color: palette.textMuted }}>
                  3. YT Music Playlist URL for{' '}
                  <strong style={{ color: palette.textPrimary }}>
                    {slotLanguage === 'all' ? 'All Languages' : slotLanguage} ×{' '}
                    {slotMood === 'all' ? 'All Vibes' : MOOD_LABELS[slotMood].label}
                  </strong>
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    id="yt-playlist-url"
                    type="text"
                    value={effectiveUrlValue}
                    onChange={(e) => setUrlInput(e.target.value)}
                    placeholder="https://music.youtube.com/playlist?list=PL..."
                    className="flex-1 rounded-lg border px-3 py-2 text-xs bg-black/30 focus:outline-none"
                    style={{ borderColor: palette.border, color: palette.textPrimary }}
                  />
                  <button
                    type="submit"
                    disabled={loading}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer shrink-0 disabled:opacity-60"
                    style={{ backgroundColor: palette.accent, color: palette.accentText }}
                  >
                    {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />}
                    <span>Save Slot</span>
                  </button>
                </div>
              </div>

              {errorMsg && (
                <p className="text-xs text-rose-400" role="alert">
                  {errorMsg}
                </p>
              )}
              {successMsg && (
                <p className="text-xs text-emerald-400" role="status">
                  {successMsg}
                </p>
              )}
            </form>

            {/* Stored Custom Slots for THIS Page */}
            <div className="pt-4 border-t space-y-2.5" style={{ borderColor: palette.border }}>
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold flex items-center gap-1.5" style={{ color: palette.textPrimary }}>
                  <FolderOpen className="w-3.5 h-3.5" style={{ color: palette.accent }} aria-hidden="true" />
                  Stored Playlists for {activeTheme.name} ({resolved.tracks.length} total songs)
                </span>
                <span className="font-mono-tabular text-[11px]" style={{ color: palette.textMuted }}>
                  {resolved.customSlots.length} custom · {resolved.builtInBuckets.length} default
                </span>
              </div>

              {resolved.customSlots.length > 0 && (
                <div className="space-y-1.5">
                  {resolved.customSlots.map((slot) => {
                    const langLabel = slot.language === 'all' ? 'All Languages' : slot.language;
                    const moodLabel = slot.mood === 'all' ? 'All Vibes' : MOOD_LABELS[slot.mood].label;
                    return (
                      <div
                        key={slot.slotKey}
                        className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs"
                        style={{
                          backgroundColor: palette.surfaceElevated,
                          borderColor: `${palette.accent}55`,
                        }}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 font-semibold truncate">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
                            <span>
                              {langLabel} × {moodLabel}
                            </span>
                            <span className="font-mono-tabular text-[11px] font-normal" style={{ color: palette.textMuted }}>
                              ({slot.tracks.length} songs)
                            </span>
                          </div>
                          <div className="text-[11px] truncate mt-0.5" style={{ color: palette.textMuted }}>
                            {slot.playlistTitle || slot.playlistUrl}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setSlotLanguage(slot.language);
                              setSlotMood(slot.mood);
                              setUrlInput(slot.playlistUrl);
                            }}
                            className="px-2 py-1 rounded-md text-[11px] border cursor-pointer hover:bg-white/8"
                            style={{ borderColor: palette.border, color: palette.textPrimary }}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => void onDeleteSlot(slot.slotKey)}
                            aria-label={`Remove ${langLabel} ${moodLabel} playlist`}
                            className="p-1.5 rounded-md text-rose-400 cursor-pointer hover:bg-rose-500/15"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Built-in Page Buckets */}
              <div className="space-y-1.5">
                {resolved.builtInBuckets.map((bucket) => {
                  const key = buildPlaylistSlotKey(bucket.language, bucket.mood);
                  const overridden = Boolean(pageConfig.slots[key]);
                  return (
                    <div
                      key={bucket.id}
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs"
                      style={{
                        backgroundColor: 'rgba(255,255,255,0.02)',
                        borderColor: palette.border,
                        opacity: overridden ? 0.55 : 1,
                      }}
                    >
                      <div className="min-w-0">
                        <div className="font-medium truncate" style={{ color: palette.textPrimary }}>
                          {bucket.label}{' '}
                          <span className="font-mono-tabular text-[11px]" style={{ color: palette.textMuted }}>
                            ({bucket.tracks.length} default {bucket.tracks.length === 1 ? 'song' : 'songs'})
                          </span>
                        </div>
                        <div className="text-[11px] truncate" style={{ color: palette.textMuted }}>
                          {overridden ? 'Overridden by your custom playlist above' : bucket.playlistUrl}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSlotLanguage(bucket.language);
                          setSlotMood(bucket.mood);
                          setUrlInput(pageConfig.slots[key]?.playlistUrl ?? bucket.playlistUrl);
                        }}
                        className="px-2.5 py-1 rounded-md border text-[11px] font-medium cursor-pointer shrink-0 hover:bg-white/8"
                        style={{ borderColor: palette.border, color: palette.accent }}
                      >
                        Customize
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-4 space-y-4 text-xs sm:text-sm leading-relaxed" style={{ color: palette.textMuted }}>
            <div
              className="p-4 rounded-xl border space-y-2"
              style={{ backgroundColor: palette.surfaceElevated, borderColor: palette.border }}
            >
              <div className="flex items-center gap-2 font-semibold" style={{ color: palette.textPrimary }}>
                <ShieldCheck className="w-4 h-4 text-emerald-400" aria-hidden="true" />
                <span>Server Status: {hasApiKeyOnServer ? 'YOUTUBE_API_KEY Active' : 'Direct Public Parser Active (No Key Needed)'}</span>
              </div>
              <p className="text-xs">
                Even without an API key, public or unlisted playlists are fetched directly by the backend. Adding a free YouTube Data API v3 key enables fetching 50+ tracks with exact durations.
              </p>
            </div>

            <div className="space-y-2.5">
              <h3 className="font-semibold text-sm" style={{ color: palette.textPrimary }}>
                Per-Page Architecture &amp; Zero-Ads Checklist:
              </h3>
              <ol className="list-decimal pl-5 space-y-2 text-xs sm:text-sm">
                <li>
                  <strong style={{ color: palette.textPrimary }}>Dedicated Page Route</strong> — This manager only configures <code className="px-1 py-0.5 rounded bg-black/40">/{activeTheme.slug}</code>. Switch to any other station page to manage its own independent Language &amp; Mood slots.
                </li>
                <li>
                  <strong style={{ color: palette.textPrimary }}>Public or Unlisted YT Music Links</strong> — Make sure each Language × Mood playlist is Public or Unlisted so tracks fetch cleanly.
                </li>
                <li>
                  <strong style={{ color: palette.textPrimary }}>Zero-Ads Playback</strong> — Embedded audio routes through <code className="px-1 py-0.5 rounded bg-black/40">youtube-nocookie.com</code> with player chrome disabled.
                </li>
              </ol>

              <a
                href="https://console.cloud.google.com/apis/library/youtube.googleapis.com"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-medium hover:underline pt-1"
                style={{ color: palette.accent }}
              >
                <span>Open Google Cloud YouTube Data API v3</span>
                <ExternalLink className="w-3 h-3" aria-hidden="true" />
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
