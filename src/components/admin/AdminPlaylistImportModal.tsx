import { useEffect, useMemo, useState } from 'react';
import {
  CheckSquare,
  Download,
  Globe2,
  Layers,
  Link2,
  ListMusic,
  Loader2,
  Music2,
  Square,
  X,
} from 'lucide-react';
import { MOOD_LABELS } from '../../data/themes';
import { formatFirestoreActionError } from '../../firebase/catalogService';
import type { FirestoreSongDoc, FirestoreThemeDoc, SongFormInput } from '../../types/firebase';
import type { MoodTag, TrackItem } from '../../types/radio';
import {
  enrichYouTubeVideoMetadata,
  fetchMultiplePlaylistsWithFallback,
} from '../../utils/clientYoutubePlaylist';
import {
  COMMON_LANGUAGES,
  parseBulkPlaylistText,
  prepareBulkImportTracks,
  VALID_MOODS,
  type BulkImportDraftTrack,
} from '../../utils/firebaseCatalog';
import {
  extractMultiplePlaylistIds,
  splitBulkInputIntoPlaylistsAndVideos,
} from '../../utils/playlistParser';
import { ModernSelect, type ModernSelectOption } from './ModernSelect';

interface AdminPlaylistImportModalProps {
  open: boolean;
  themes: FirestoreThemeDoc[];
  existingSongs: FirestoreSongDoc[];
  defaultThemeId: string;
  onClose: () => void;
  onImport: (
    themeId: string,
    songs: SongFormInput[],
    skipDuplicates: boolean,
  ) => Promise<{ addedCount: number; skippedCount: number }>;
}

const API_BASE = ((import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '').replace(
  /\/+$/,
  '',
);

type ImportTab = 'youtube-playlist' | 'bulk-links';

export function AdminPlaylistImportModal({
  open,
  themes,
  existingSongs,
  defaultThemeId,
  onClose,
  onImport,
}: AdminPlaylistImportModalProps) {
  const [mode, setMode] = useState<ImportTab>('youtube-playlist');
  const [targetThemeId, setTargetThemeId] = useState(defaultThemeId);
  const [languageMode, setLanguageMode] = useState<string>('auto');
  const [customLanguage, setCustomLanguage] = useState('');
  const [useAutoMoods, setUseAutoMoods] = useState(true);
  const [selectedMoods, setSelectedMoods] = useState<MoodTag[]>(['relaxed']);
  const [skipDuplicates, setSkipDuplicates] = useState(true);

  const [playlistUrlsText, setPlaylistUrlsText] = useState('');
  const [bulkText, setBulkText] = useState('');
  const [fetchedTitle, setFetchedTitle] = useState<string | null>(null);
  const [rawFetchedTracks, setRawFetchedTracks] = useState<TrackItem[]>([]);
  const [draftTracks, setDraftTracks] = useState<BulkImportDraftTrack[]>([]);

  const [fetching, setFetching] = useState(false);
  const [fetchStatus, setFetchStatus] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [warningNotice, setWarningNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setWarningNotice(null);
    setFetchStatus(null);
    const initialTheme = themes.find((t) => t.id === defaultThemeId) ?? themes[0];
    setTargetThemeId(initialTheme?.id ?? '');
    setSelectedMoods(initialTheme?.moods?.length ? [initialTheme.moods[0]] : ['relaxed']);
    setFetchedTitle(null);
    setRawFetchedTracks([]);
    setDraftTracks([]);
    setPlaylistUrlsText('');
    setBulkText('');
    setLanguageMode('auto');
    setCustomLanguage('');
    setUseAutoMoods(true);
    setSkipDuplicates(true);
  }, [open, defaultThemeId, themes]);

  const effectiveLanguage =
    languageMode === '__custom__' ? customLanguage.trim() || 'Hindi' : languageMode;

  const detectedPlaylistIds = useMemo(
    () => extractMultiplePlaylistIds(playlistUrlsText),
    [playlistUrlsText],
  );

  const existingSongsInTarget = useMemo(
    () => existingSongs.filter((s) => s.themeId === targetThemeId),
    [existingSongs, targetThemeId],
  );

  // Re-evaluate duplicates, languages, and moods whenever settings or fetched tracks change
  useEffect(() => {
    if (rawFetchedTracks.length === 0) {
      setDraftTracks([]);
      return;
    }
    const prepared = prepareBulkImportTracks(
      rawFetchedTracks,
      existingSongsInTarget,
      effectiveLanguage,
      selectedMoods,
      useAutoMoods,
    );
    setDraftTracks(prepared);
  }, [rawFetchedTracks, existingSongsInTarget, effectiveLanguage, selectedMoods, useAutoMoods]);

  const themeOptions: Array<ModernSelectOption<string>> = useMemo(
    () =>
      themes.map((t) => ({
        value: t.id,
        label: t.name,
        badge: t.isBlocked ? 'Blocked' : undefined,
        accentColor: t.accentColor,
      })),
    [themes],
  );

  const languageOptions: Array<ModernSelectOption<string>> = useMemo(
    () => [
      { value: 'auto', label: 'Auto-Detect per Song' },
      ...COMMON_LANGUAGES.map((lang) => ({ value: lang, label: lang })),
      { value: '__custom__', label: 'Custom Language...' },
    ],
    [],
  );

  if (!open) return null;

  const selectedCount = draftTracks.filter((t) => t.selected).length;
  const duplicateCount = draftTracks.filter((t) => t.isDuplicate).length;

  const toggleMood = (mood: MoodTag) => {
    setSelectedMoods((prev) => {
      if (prev.includes(mood)) {
        return prev.length > 1 ? prev.filter((m) => m !== mood) : prev;
      }
      return [...prev, mood];
    });
  };

  const handleFetchYouTubePlaylists = async () => {
    setError(null);
    setWarningNotice(null);

    if (detectedPlaylistIds.length === 0) {
      setError(
        'Please paste one or more valid YouTube / YT Music playlist links containing ?list=... (one per line).',
      );
      return;
    }

    setFetching(true);
    setFetchStatus(
      detectedPlaylistIds.length > 1
        ? `Fetching ${detectedPlaylistIds.length} playlists...`
        : 'Fetching playlist...',
    );

    try {
      const result = await fetchMultiplePlaylistsWithFallback(detectedPlaylistIds, {
        apiBase: API_BASE,
        explicitLanguage: effectiveLanguage !== 'auto' ? effectiveLanguage : undefined,
        explicitMood: !useAutoMoods ? selectedMoods[0] : undefined,
        fallbackMoods: selectedMoods,
        onProgress: (msg) => setFetchStatus(msg),
      });

      if (result.tracks.length === 0) {
        const firstReason =
          result.failedPlaylists[0]?.reason ||
          'Could not find public tracks in the pasted playlist(s). Make sure visibility is Public or Unlisted.';
        throw new Error(firstReason);
      }

      if (result.failedPlaylists.length > 0) {
        setWarningNotice(
          `${result.playlistTitles.length} playlist(s) loaded, ${result.failedPlaylists.length} could not be fetched (private or unavailable).`,
        );
      }

      const titleSummary =
        result.playlistTitles.length === 1
          ? result.playlistTitles[0]
          : `${result.playlistTitles.length} Playlists Combined`;

      setFetchedTitle(titleSummary);
      setRawFetchedTracks(result.tracks);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch playlist(s).');
    } finally {
      setFetching(false);
      setFetchStatus(null);
    }
  };

  const handleParseBulkLinks = async () => {
    setError(null);
    setWarningNotice(null);

    const { playlistIds, remainingText } = splitBulkInputIntoPlaylistsAndVideos(bulkText);
    const parsedVideos = parseBulkPlaylistText(remainingText, effectiveLanguage, selectedMoods);

    if (playlistIds.length === 0 && parsedVideos.length === 0) {
      setError(
        'No valid YouTube video links, playlist links, or 11-character Video IDs found. Paste one per line (or Title | Artist | URL).',
      );
      return;
    }

    setFetching(true);
    try {
      const mergedTracks: TrackItem[] = [];
      const seenVideoIds = new Set<string>();

      // 1. Expand any playlist links pasted into the bulk box
      if (playlistIds.length > 0) {
        setFetchStatus(
          `Expanding ${playlistIds.length} ${playlistIds.length === 1 ? 'playlist' : 'playlists'}...`,
        );
        const playlistResult = await fetchMultiplePlaylistsWithFallback(playlistIds, {
          apiBase: API_BASE,
          explicitLanguage: effectiveLanguage !== 'auto' ? effectiveLanguage : undefined,
          explicitMood: !useAutoMoods ? selectedMoods[0] : undefined,
          fallbackMoods: selectedMoods,
          onProgress: (msg) => setFetchStatus(msg),
        });
        for (const track of playlistResult.tracks) {
          if (!seenVideoIds.has(track.videoId)) {
            seenVideoIds.add(track.videoId);
            mergedTracks.push(track);
          }
        }
        if (playlistResult.failedPlaylists.length > 0) {
          setWarningNotice(
            `${playlistResult.failedPlaylists.length} playlist link(s) could not be expanded (private or invalid).`,
          );
        }
      }

      // 2. Enrich standalone video links whose titles defaulted to "YouTube Track (...)"
      if (parsedVideos.length > 0) {
        const needsMetadata = parsedVideos
          .filter((t) => t.title.startsWith('YouTube Track ('))
          .map((t) => t.videoId);

        let enrichedVideos = parsedVideos;
        if (needsMetadata.length > 0) {
          setFetchStatus(`Resolving song titles (0/${needsMetadata.length})...`);
          const metaMap = await enrichYouTubeVideoMetadata(
            needsMetadata,
            API_BASE,
            (done, total) => setFetchStatus(`Resolving song titles (${done}/${total})...`),
          );
          enrichedVideos = parsedVideos.map((t) => {
            const info = metaMap[t.videoId];
            if (!info) return t;
            return {
              ...t,
              title: info.title,
              artist: info.artist,
              thumbnail: info.thumbnail || t.thumbnail,
            };
          });
        }

        for (const track of enrichedVideos) {
          if (!seenVideoIds.has(track.videoId)) {
            seenVideoIds.add(track.videoId);
            mergedTracks.push(track);
          }
        }
      }

      if (mergedTracks.length === 0) {
        setError('Could not load any songs from the pasted links. Verify the links are public.');
        return;
      }

      setFetchedTitle(
        playlistIds.length > 0
          ? `Bulk Import (${mergedTracks.length} songs from playlists & links)`
          : `Bulk Paste (${mergedTracks.length} links)`,
      );
      setRawFetchedTracks(mergedTracks);
    } finally {
      setFetching(false);
      setFetchStatus(null);
    }
  };

  const handleToggleAll = (selectAll: boolean) => {
    setDraftTracks((prev) =>
      prev.map((t) => ({
        ...t,
        selected: selectAll ? !(skipDuplicates && t.isDuplicate) : false,
      })),
    );
  };

  const handleToggleTrack = (tempId: string) => {
    setDraftTracks((prev) =>
      prev.map((t) => (t.tempId === tempId ? { ...t, selected: !t.selected } : t)),
    );
  };

  const handleConfirmImport = async () => {
    setError(null);
    if (!targetThemeId) {
      setError('Please select a target theme first (sync or create a theme if none exist).');
      return;
    }

    const chosen = draftTracks.filter((t) => t.selected);
    if (chosen.length === 0) {
      setError('Select at least one song to import.');
      return;
    }

    const baseSortOrder = existingSongsInTarget.length;
    const inputs: SongFormInput[] = chosen.map((t, idx) => ({
      themeId: targetThemeId,
      videoId: t.videoId,
      title: t.title,
      artist: t.artist,
      language: t.language,
      moods: t.moods,
      durationSec: t.durationSec,
      durationLabel: t.durationLabel,
      thumbnail: t.thumbnail,
      isBlocked: false,
      sortOrder: baseSortOrder + idx,
    }));

    setImporting(true);
    try {
      await onImport(targetThemeId, inputs, skipDuplicates);
      onClose();
    } catch (err) {
      setError(formatFirestoreActionError(err, 'Batch import to Firestore failed.'));
    } finally {
      setImporting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Import Full Playlist"
      data-testid="playlist-import-modal"
    >
      <div className="w-full sm:max-w-3xl max-h-[92dvh] sm:max-h-[90dvh] flex flex-col rounded-t-3xl sm:rounded-2xl border-t sm:border border-white/14 bg-[#14110f] text-stone-100 overflow-hidden shadow-2xl">
        {/* Drag handle on mobile */}
        <div className="sm:hidden pt-2.5 flex justify-center shrink-0">
          <div className="w-10 h-1 rounded-full bg-white/20" aria-hidden="true" />
        </div>

        {/* Sticky Modal Header */}
        <div className="shrink-0 flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 sm:py-4 border-b border-white/10 bg-[#14110f]">
          <div className="min-w-0">
            <h2 className="text-base font-bold text-white flex items-center gap-2 truncate">
              <ListMusic className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
              <span className="truncate">Import Playlists to Firebase</span>
            </h2>
            <p className="text-xs text-stone-400 mt-0.5 truncate">
              Paste one or multiple YouTube / YT Music playlists, or individual song links at once.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close playlist importer"
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl text-stone-400 hover:text-white hover:bg-white/5 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar p-4 sm:p-6 space-y-5 overscroll-contain touch-pan-y">
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-xs text-rose-200 leading-relaxed"
            >
              {error}
            </div>
          )}

          {warningNotice && (
            <div
              role="status"
              className="rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-xs text-amber-200 leading-relaxed"
            >
              {warningNotice}
            </div>
          )}

          {/* Mode Switcher */}
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-white/[0.04] border border-white/10">
            <button
              type="button"
              onClick={() => {
                setMode('youtube-playlist');
                setError(null);
              }}
              className={`min-h-[40px] px-3 py-2 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                mode === 'youtube-playlist'
                  ? 'bg-amber-500 text-stone-950'
                  : 'text-stone-400 hover:text-white'
              }`}
            >
              <ListMusic className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">YouTube Playlist(s)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('bulk-links');
                setError(null);
              }}
              className={`min-h-[40px] px-3 py-2 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                mode === 'bulk-links'
                  ? 'bg-amber-500 text-stone-950'
                  : 'text-stone-400 hover:text-white'
              }`}
            >
              <Link2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">Paste Multiple Links</span>
            </button>
          </div>

          {/* Target Theme & Language (Clean Compact Dropdowns) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1.5">
              <span className="text-xs text-stone-300 font-medium block">Target Station Theme *</span>
              <ModernSelect
                value={targetThemeId}
                options={themeOptions}
                onChange={setTargetThemeId}
                ariaLabel="Select target station theme"
                sheetTitle="Select Target Theme"
                placeholder="Choose theme..."
                icon={<Layers className="w-4 h-4" />}
                testId="import-theme-select"
              />
            </div>

            <div className="space-y-1.5">
              <span className="text-xs text-stone-300 font-medium block">Song Language</span>
              <ModernSelect
                value={languageMode}
                options={languageOptions}
                onChange={setLanguageMode}
                ariaLabel="Select language assignment"
                sheetTitle="Assign Song Language"
                icon={<Globe2 className="w-4 h-4" />}
                testId="import-language-select"
              />
            </div>
          </div>

          {languageMode === '__custom__' && (
            <label className="block space-y-1.5 text-xs">
              <span className="text-stone-300 font-medium">Custom Language Name *</span>
              <input
                type="text"
                maxLength={40}
                value={customLanguage}
                onChange={(e) => setCustomLanguage(e.target.value)}
                placeholder="e.g. Gujarati, Rajasthani, Bengali"
                className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-white/[0.04] border border-white/12 text-sm text-white focus:outline-none focus:border-amber-500"
              />
            </label>
          )}

          {/* Mood Assignment */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-stone-300 font-medium">Mood Tags for Imported Songs</span>
              <label className="inline-flex items-center gap-2 text-xs text-stone-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={useAutoMoods}
                  onChange={(e) => setUseAutoMoods(e.target.checked)}
                  className="w-4 h-4 accent-amber-500 rounded"
                />
                <span>Auto-detect moods per track</span>
              </label>
            </div>
            {!useAutoMoods && (
              <div className="flex flex-wrap gap-2">
                {VALID_MOODS.map((mood) => {
                  const active = selectedMoods.includes(mood);
                  return (
                    <button
                      key={mood}
                      type="button"
                      onClick={() => toggleMood(mood)}
                      className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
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
            )}
          </div>

          {/* Input Source */}
          {mode === 'youtube-playlist' ? (
            <div className="space-y-2.5">
              <label className="block space-y-1.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-stone-300 font-medium">
                    YouTube / YT Music Playlist URL(s) — 1 or multiple (one per line)
                  </span>
                  {detectedPlaylistIds.length > 0 && (
                    <span
                      className="text-[11px] font-mono-tabular text-amber-400"
                      data-testid="detected-playlist-count"
                    >
                      {detectedPlaylistIds.length}{' '}
                      {detectedPlaylistIds.length === 1 ? 'playlist' : 'playlists'} ready
                    </span>
                  )}
                </div>
                <textarea
                  rows={3}
                  value={playlistUrlsText}
                  onChange={(e) => setPlaylistUrlsText(e.target.value)}
                  placeholder={`https://youtube.com/playlist?list=PL...\nhttps://music.youtube.com/playlist?list=PL...`}
                  data-testid="import-playlist-url-input"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/12 text-xs sm:text-sm font-mono-tabular text-white placeholder:text-stone-500 focus:outline-none focus:border-amber-500"
                />
              </label>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <p className="text-[11px] text-stone-500">
                  Works on all hosts. Paste 1 or multiple Public / Unlisted YouTube playlists at once.
                </p>
                <button
                  type="button"
                  onClick={handleFetchYouTubePlaylists}
                  disabled={fetching || !playlistUrlsText.trim()}
                  data-testid="fetch-playlist-button"
                  className="w-full sm:w-auto min-h-[42px] px-5 py-2 rounded-xl bg-amber-500 text-stone-950 text-xs font-semibold hover:bg-amber-400 transition-colors cursor-pointer inline-flex items-center justify-center gap-2 whitespace-nowrap disabled:opacity-50"
                >
                  {fetching ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                      <span className="truncate max-w-[240px]">
                        {fetchStatus || 'Fetching...'}
                      </span>
                    </>
                  ) : (
                    <>
                      <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>
                        {detectedPlaylistIds.length > 1
                          ? `Fetch ${detectedPlaylistIds.length} Playlists`
                          : 'Fetch Playlist'}
                      </span>
                    </>
                  )}
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-2.5">
              <label className="block space-y-1.5 text-xs">
                <span className="text-stone-300 font-medium">
                  Paste YouTube Video or Playlist Links (one per line, or Title | Artist | URL)
                </span>
                <textarea
                  rows={5}
                  value={bulkText}
                  onChange={(e) => setBulkText(e.target.value)}
                  data-testid="import-bulk-links-textarea"
                  placeholder={`https://www.youtube.com/watch?v=...\nhttps://youtube.com/playlist?list=PL...\nKesariya | Arijit Singh | https://music.youtube.com/watch?v=...`}
                  className="w-full px-3.5 py-3 rounded-xl bg-white/[0.04] border border-white/12 text-xs font-mono-tabular text-white placeholder:text-stone-500 focus:outline-none focus:border-amber-500"
                />
              </label>
              <button
                type="button"
                onClick={handleParseBulkLinks}
                disabled={fetching || !bulkText.trim()}
                data-testid="parse-bulk-links-button"
                className="w-full sm:w-auto min-h-[42px] px-5 py-2 rounded-xl bg-amber-500 text-stone-950 text-xs font-semibold hover:bg-amber-400 transition-colors cursor-pointer inline-flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {fetching ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                    <span className="truncate max-w-[260px]">
                      {fetchStatus || 'Resolving Song Titles...'}
                    </span>
                  </>
                ) : (
                  <>
                    <Music2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Preview Songs</span>
                  </>
                )}
              </button>
            </div>
          )}

          {/* Fetched Track Preview List */}
          {draftTracks.length > 0 && (
            <div className="rounded-2xl border border-white/10 bg-white/[0.02] overflow-hidden">
              <div className="px-4 py-3 border-b border-white/10 flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-white truncate">
                    {fetchedTitle || 'Fetched Tracks'}
                  </div>
                  <div className="text-[11px] text-stone-400 font-mono-tabular">
                    {draftTracks.length} found · {selectedCount} selected
                    {duplicateCount > 0 ? ` · ${duplicateCount} already in theme` : ''}
                  </div>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => handleToggleAll(true)}
                    className="px-2.5 py-1.5 rounded-lg border border-white/12 text-stone-300 hover:text-white cursor-pointer"
                  >
                    Select All
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleAll(false)}
                    className="px-2.5 py-1.5 rounded-lg border border-white/12 text-stone-400 hover:text-white cursor-pointer"
                  >
                    Clear
                  </button>
                </div>
              </div>

              <div className="max-h-64 overflow-y-auto no-scrollbar divide-y divide-white/[0.06]">
                {draftTracks.map((track) => (
                  <button
                    key={track.tempId}
                    type="button"
                    onClick={() => handleToggleTrack(track.tempId)}
                    className={`w-full px-3.5 py-2.5 flex items-center gap-3 text-left transition-colors cursor-pointer ${
                      track.selected ? 'bg-amber-500/[0.06]' : 'opacity-60 hover:opacity-90'
                    }`}
                  >
                    {track.selected ? (
                      <CheckSquare className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
                    ) : (
                      <Square className="w-4 h-4 text-stone-500 shrink-0" aria-hidden="true" />
                    )}
                    <img
                      src={track.thumbnail}
                      alt={track.title}
                      referrerPolicy="no-referrer"
                      className="w-11 h-8 rounded-md object-cover bg-stone-900 border border-white/10 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold text-white truncate">{track.title}</div>
                      <div className="text-[11px] text-stone-400 truncate">
                        {track.artist} · {track.language} ·{' '}
                        <span className="font-mono-tabular">{track.durationLabel}</span>
                      </div>
                    </div>
                    {track.isDuplicate && (
                      <span className="text-[10px] font-medium text-amber-400 shrink-0">
                        Already added
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Sticky Footer */}
        <div
          className="shrink-0 px-4 sm:px-6 py-3.5 border-t border-white/10 bg-[#14110f] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          style={{ paddingBottom: 'max(0.875rem, env(safe-area-inset-bottom))' }}
        >
          <label className="inline-flex items-center gap-2 text-xs text-stone-300 cursor-pointer">
            <input
              type="checkbox"
              checked={skipDuplicates}
              onChange={(e) => setSkipDuplicates(e.target.checked)}
              className="w-4 h-4 accent-amber-500 rounded"
            />
            <span>Skip songs already in this theme</span>
          </label>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 sm:flex-none min-h-[42px] px-4 py-2 rounded-xl border border-white/12 text-xs font-medium text-stone-300 hover:bg-white/5 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmImport}
              disabled={importing || selectedCount === 0 || !targetThemeId}
              data-testid="confirm-playlist-import-button"
              className="flex-1 sm:flex-none min-h-[42px] px-5 py-2 rounded-xl bg-amber-500 text-stone-950 text-xs font-semibold hover:bg-amber-400 transition-colors cursor-pointer disabled:opacity-45 inline-flex items-center justify-center gap-2"
            >
              {importing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>Importing...</span>
                </>
              ) : (
                <span>
                  Import {selectedCount > 0 ? `${selectedCount} ` : ''}
                  {selectedCount === 1 ? 'Song' : 'Songs'}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
