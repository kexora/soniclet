import type {
  CatalogSongEntry,
  CatalogThemeEntry,
  CompactCatalogSong,
  SongFormInput,
  ThemeFormInput,
} from '../types/catalog';
import type {
  ArtworkMode,
  MoodTag,
  SfxKind,
  ThemeConfig,
  ThemePalette,
  TimePeriod,
  TrackItem,
} from '../types/radio';
import { formatDurationSeconds, inferTrackLanguage, inferTrackMoods } from './playlistParser';

export const VALID_MOODS: readonly MoodTag[] = [
  'happy',
  'romantic',
  'sad',
  'breakup',
  'party',
  'relaxed',
  'energetic',
  'flirty',
] as const;

export const VALID_SFX_KINDS: readonly SfxKind[] = [
  'snip',
  'horn',
  'dholak',
  'whistle',
  'hammer',
  'radio',
  'ping',
] as const;

export const VALID_TIME_PERIODS: readonly TimePeriod[] = [
  'morning',
  'workday',
  'evening',
  'lateNight',
] as const;

export const COMMON_LANGUAGES: readonly string[] = [
  'Hindi',
  'Punjabi',
  'Bhojpuri',
  'Haryanvi',
  'English',
  'Tamil',
  'Telugu',
  'Marathi',
] as const;

export const VALID_ARTWORK_MODES: readonly ArtworkMode[] = [
  'default',
  'svg',
  'image',
  'video',
] as const;

export const SLUG_ID_REGEX = /^[a-z0-9-]+$/;
export const DOC_ID_REGEX = /^[a-zA-Z0-9_-]+$/;
export const HEX_COLOR_REGEX = /^#[0-9a-fA-F]{6}$/;
export const ICON_ID_REGEX = /^[a-z0-9:-]*$/;
export const ARTWORK_PRESET_REGEX = /^[a-z0-9-]*$/;

export function clampString(value: string | undefined | null, maxLen: number): string {
  return (value ?? '').trim().slice(0, maxLen);
}

export function slugifyThemeId(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 64);
}

export function extractYouTubeVideoId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();

    if (host === 'youtu.be') {
      const id = parsed.pathname.replace(/^\/+/, '').split('/')[0];
      if (id && /^[a-zA-Z0-9_-]{6,32}$/.test(id)) return id;
    }

    if (host.includes('youtube.com')) {
      const vParam = parsed.searchParams.get('v');
      if (vParam && /^[a-zA-Z0-9_-]{6,32}$/.test(vParam)) return vParam;

      const segments = parsed.pathname.split('/').filter(Boolean);
      const markerIdx = segments.findIndex((s) => ['embed', 'shorts', 'live', 'v'].includes(s));
      if (markerIdx !== -1 && segments[markerIdx + 1]) {
        const candidate = segments[markerIdx + 1];
        if (/^[a-zA-Z0-9_-]{6,32}$/.test(candidate)) return candidate;
      }
    }
  } catch {
    // Not a valid URL
  }

  return null;
}

export function parseDurationInput(input: string | number): {
  durationSec: number;
  durationLabel: string;
} {
  if (typeof input === 'number' && Number.isFinite(input) && input >= 0) {
    const sec = Math.min(7200, Math.round(input));
    return { durationSec: sec, durationLabel: formatDurationSeconds(sec) };
  }
  const str = String(input ?? '').trim();
  const mmss = str.match(/^(\d{1,3}):(\d{2})$/);
  if (mmss) {
    const sec = Math.min(7200, Number(mmss[1]) * 60 + Number(mmss[2]));
    return { durationSec: sec, durationLabel: formatDurationSeconds(sec) };
  }
  const numeric = Number(str);
  if (Number.isFinite(numeric) && numeric > 0) {
    const sec = Math.min(7200, Math.round(numeric));
    return { durationSec: sec, durationLabel: formatDurationSeconds(sec) };
  }
  return { durationSec: 225, durationLabel: '3:45' };
}

function getRelativeLuminance(hex: string): number {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const toLinear = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

export function buildThemePaletteFromColors(
  bgColor: string,
  accentColor: string,
  heroShadow: string,
): ThemePalette {
  const safeBg = HEX_COLOR_REGEX.test(bgColor) ? bgColor : '#120E0B';
  const safeAccent = HEX_COLOR_REGEX.test(accentColor) ? accentColor : '#F59E0B';
  const safeShadow = HEX_COLOR_REGEX.test(heroShadow) ? heroShadow : safeAccent;
  const accentText = getRelativeLuminance(safeAccent) > 0.42 ? '#0F0D0B' : '#FFFFFF';

  return {
    bg: safeBg,
    bgGradient: `radial-gradient(circle at 50% 24%, ${safeAccent}24 0%, ${safeBg} 68%)`,
    surface: 'rgba(18, 15, 14, 0.76)',
    surfaceElevated: 'rgba(28, 24, 22, 0.9)',
    border: `${safeAccent}38`,
    textPrimary: '#FFFBF5',
    textMuted: '#D6CFC7',
    accent: safeAccent,
    accentText,
    heroShadow: safeShadow,
  };
}

export function sanitizeThemePayload(input: ThemeFormInput): CatalogThemeEntry {
  const id = slugifyThemeId(input.id || input.slug || input.name);
  if (!id || id.length < 2 || !SLUG_ID_REGEX.test(id)) {
    throw new Error('Theme slug must be at least 2 lowercase letters, numbers, or hyphens.');
  }
  const slug = slugifyThemeId(input.slug || id) || id;
  const name = clampString(input.name, 80);
  const hindiTitle = clampString(input.hindiTitle || name, 80);
  if (!name) throw new Error('Theme name is required.');

  const moods = Array.from(
    new Set(input.moods.filter((m): m is MoodTag => VALID_MOODS.includes(m))),
  ).slice(0, 8);
  if (moods.length === 0) moods.push('relaxed');

  const sfxKind = VALID_SFX_KINDS.includes(input.sfxKind) ? input.sfxKind : 'horn';
  const bestTimePeriod = VALID_TIME_PERIODS.includes(input.bestTimePeriod)
    ? input.bestTimePeriod
    : 'evening';

  const accentColor = HEX_COLOR_REGEX.test(input.accentColor) ? input.accentColor : '#F59E0B';
  const bgColor = HEX_COLOR_REGEX.test(input.bgColor) ? input.bgColor : '#120E0B';
  const heroShadow = HEX_COLOR_REGEX.test(input.heroShadow) ? input.heroShadow : accentColor;

  const rawIconId = clampString(input.iconId, 64).toLowerCase();
  const iconId = ICON_ID_REGEX.test(rawIconId) ? rawIconId : '';

  const artworkMode: ArtworkMode =
    input.artworkMode && VALID_ARTWORK_MODES.includes(input.artworkMode)
      ? input.artworkMode
      : 'default';

  const rawPresetId = clampString(input.artworkPresetId, 64).toLowerCase();
  const artworkPresetId = ARTWORK_PRESET_REGEX.test(rawPresetId) ? rawPresetId : '';

  const rawArtworkUrl = clampString(input.artworkUrl, 600);
  if ((artworkMode === 'image' || artworkMode === 'video') && rawArtworkUrl.length > 0) {
    if (!/^https:\/\/.+$/i.test(rawArtworkUrl)) {
      throw new Error('Custom background image/video URL must start with https://');
    }
  }
  const artworkUrl =
    (artworkMode === 'image' || artworkMode === 'video') && /^https:\/\/.+$/i.test(rawArtworkUrl)
      ? rawArtworkUrl
      : '';

  return {
    id,
    slug,
    name,
    hindiTitle,
    topKicker: clampString(input.topKicker, 100),
    subKicker: clampString(input.subKicker, 120),
    description: clampString(input.description, 300),
    sfxKind,
    sfxEnglishLabel: clampString(input.sfxEnglishLabel || 'Play SFX', 60),
    sfxHindiLabel: clampString(input.sfxHindiLabel || input.sfxEnglishLabel || 'साउंड इफेक्ट', 60),
    moods,
    bestTimePeriod,
    accentColor,
    bgColor,
    heroShadow,
    isBuiltIn: Boolean(input.isBuiltIn),
    isBlocked: Boolean(input.isBlocked),
    sortOrder: Math.max(0, Math.min(1000, Math.round(Number(input.sortOrder) || 0))),
    iconId,
    artworkMode,
    artworkPresetId,
    artworkUrl,
  };
}

export function sanitizeSongPayload(input: SongFormInput): CatalogSongEntry {
  const videoId = extractYouTubeVideoId(input.videoId);
  if (!videoId) {
    throw new Error('Please enter a valid YouTube URL or Video ID.');
  }

  const themeId = slugifyThemeId(input.themeId);
  if (!themeId || themeId.length < 2 || !SLUG_ID_REGEX.test(themeId)) {
    throw new Error('Please select a valid theme.');
  }

  const title = clampString(input.title, 180);
  if (!title) throw new Error('Song title is required.');

  const artist = clampString(input.artist || 'Soniclet Selection', 120);
  const language = clampString(input.language || 'Hindi', 40);
  if (language.length < 2) throw new Error('Song language must be at least 2 characters.');

  const moods = Array.from(
    new Set(input.moods.filter((m): m is MoodTag => VALID_MOODS.includes(m))),
  ).slice(0, 8);
  if (moods.length === 0) moods.push('relaxed');

  const parsedDur = parseDurationInput(input.durationLabel || input.durationSec);
  const rawId =
    input.id && DOC_ID_REGEX.test(input.id)
      ? input.id.slice(0, 128)
      : `${themeId}_${videoId}`.slice(0, 128);

  const thumbnail = clampString(
    input.thumbnail || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
    500,
  );

  return {
    id: rawId,
    themeId,
    videoId,
    title,
    artist,
    language,
    moods,
    durationSec: parsedDur.durationSec,
    durationLabel: clampString(parsedDur.durationLabel, 16),
    thumbnail,
    isBlocked: Boolean(input.isBlocked),
    sortOrder: Math.max(0, Math.min(10000, Math.round(Number(input.sortOrder) || 0))),
  };
}

export function compactSongToEntry(
  themeId: string,
  raw: CompactCatalogSong & { durationSec?: number; durationLabel?: string; id?: string },
  index: number,
): CatalogSongEntry {
  const videoId = extractYouTubeVideoId(raw.videoId) || raw.videoId;
  const dur = parseDurationInput(raw.duration || raw.durationLabel || raw.durationSec || '3:45');
  const moods = Array.isArray(raw.moods)
    ? Array.from(new Set(raw.moods.filter((m): m is MoodTag => VALID_MOODS.includes(m))))
    : (['relaxed'] as MoodTag[]);
  if (moods.length === 0) moods.push('relaxed');

  return {
    id: raw.id && DOC_ID_REGEX.test(raw.id) ? raw.id : `${themeId}_${videoId}_${index}`,
    themeId,
    videoId,
    title: clampString(raw.title || `Track ${index + 1}`, 180),
    artist: clampString(raw.artist || 'Soniclet Selection', 120),
    language: clampString(raw.language || 'Hindi', 40) || 'Hindi',
    moods,
    durationSec: dur.durationSec,
    durationLabel: dur.durationLabel,
    thumbnail: clampString(raw.thumbnail || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`, 500),
    isBlocked: Boolean(raw.isBlocked),
    sortOrder: index,
  };
}

export function entryToCompactSong(song: CatalogSongEntry): CompactCatalogSong {
  const defaultThumb = `https://i.ytimg.com/vi/${song.videoId}/hqdefault.jpg`;
  const compact: CompactCatalogSong = {
    videoId: song.videoId,
    title: song.title,
    artist: song.artist,
    language: song.language,
    moods: song.moods,
    duration: song.durationLabel || formatDurationSeconds(song.durationSec),
  };
  if (song.thumbnail && song.thumbnail !== defaultThumb) {
    compact.thumbnail = song.thumbnail;
  }
  if (song.isBlocked) {
    compact.isBlocked = true;
  }
  return compact;
}

export function themeEntryToConfig(
  entry: CatalogThemeEntry,
  songsForTheme: TrackItem[],
  builtInFallback?: ThemeConfig,
): ThemeConfig {
  const palette = builtInFallback
    ? {
        ...builtInFallback.palette,
        bg: entry.bgColor,
        accent: entry.accentColor,
        heroShadow: entry.heroShadow,
        accentText: buildThemePaletteFromColors(
          entry.bgColor,
          entry.accentColor,
          entry.heroShadow,
        ).accentText,
      }
    : buildThemePaletteFromColors(entry.bgColor, entry.accentColor, entry.heroShadow);

  return {
    id: entry.id,
    slug: entry.slug,
    routeAliases: builtInFallback?.routeAliases,
    name: entry.name,
    hindiTitle: entry.hindiTitle,
    topKicker: entry.topKicker,
    subKicker: entry.subKicker,
    description: entry.description,
    sfxKind: entry.sfxKind,
    sfxHindiLabel: entry.sfxHindiLabel,
    sfxEnglishLabel: entry.sfxEnglishLabel,
    moods: entry.moods,
    bestTimePeriod: entry.bestTimePeriod,
    defaultPlaylistUrl: builtInFallback?.defaultPlaylistUrl ?? '',
    defaultPlaylistId: builtInFallback?.defaultPlaylistId ?? '',
    palette,
    iconId: entry.iconId || undefined,
    artworkMode: entry.artworkMode || 'default',
    artworkPresetId: entry.artworkPresetId || undefined,
    artworkUrl: entry.artworkUrl || undefined,
    playlistBuckets: undefined,
    seedTracks: songsForTheme,
  };
}

export function songEntryToTrack(entry: CatalogSongEntry): TrackItem {
  return {
    id: entry.id,
    videoId: entry.videoId,
    title: entry.title,
    artist: entry.artist,
    durationSec: entry.durationSec,
    durationLabel: entry.durationLabel,
    thumbnail: entry.thumbnail || `https://i.ytimg.com/vi/${entry.videoId}/hqdefault.jpg`,
    language: entry.language,
    moods: entry.moods,
  };
}

export function extractBuiltInSongsForTheme(theme: ThemeConfig): CatalogSongEntry[] {
  const byVideo = new Map<string, TrackItem>();

  const addTrack = (track: TrackItem, bucketLang?: string, bucketMood?: MoodTag | 'all') => {
    const language =
      bucketLang && bucketLang !== 'all'
        ? bucketLang
        : track.language?.trim() || inferTrackLanguage(track.title, track.artist);
    const baseMoods =
      track.moods && track.moods.length > 0
        ? track.moods
        : inferTrackMoods(track.title, track.artist, theme.moods);
    const moods =
      bucketMood && bucketMood !== 'all'
        ? Array.from(new Set<MoodTag>([bucketMood, ...baseMoods]))
        : baseMoods;

    const existing = byVideo.get(track.videoId);
    if (!existing) {
      byVideo.set(track.videoId, { ...track, language, moods });
    } else {
      byVideo.set(track.videoId, {
        ...existing,
        moods: Array.from(new Set<MoodTag>([...(existing.moods ?? []), ...moods])),
      });
    }
  };

  if (theme.playlistBuckets && theme.playlistBuckets.length > 0) {
    for (const bucket of theme.playlistBuckets) {
      for (const t of bucket.tracks) {
        addTrack(t, bucket.language, bucket.mood);
      }
    }
  }
  for (const t of theme.seedTracks) {
    addTrack(t);
  }

  let idx = 0;
  const results: CatalogSongEntry[] = [];
  for (const track of byVideo.values()) {
    const safeId = `${theme.id}_${track.videoId}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
    results.push(
      sanitizeSongPayload({
        id: safeId,
        themeId: theme.id,
        videoId: track.videoId,
        title: track.title,
        artist: track.artist,
        language: track.language || 'Hindi',
        moods: track.moods && track.moods.length > 0 ? track.moods : theme.moods,
        durationSec: track.durationSec,
        durationLabel: track.durationLabel,
        thumbnail: track.thumbnail,
        isBlocked: false,
        sortOrder: idx,
      }),
    );
    idx += 1;
  }

  return results;
}

export interface BulkImportDraftTrack {
  tempId: string;
  videoId: string;
  title: string;
  artist: string;
  durationSec: number;
  durationLabel: string;
  thumbnail: string;
  language: string;
  moods: MoodTag[];
  selected: boolean;
  isDuplicate: boolean;
}

/**
 * Parses bulk-pasted YouTube links, video IDs, or "Title | Artist | URL" lines into TrackItems.
 */
export function parseBulkPlaylistText(
  rawText: string,
  defaultLanguage = 'auto',
  fallbackMoods: MoodTag[] = ['relaxed'],
): TrackItem[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith('#'));

  const seenVideoIds = new Set<string>();
  const results: TrackItem[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    let candidateUrl = '';
    let customTitle = '';
    let customArtist = '';

    if (line.includes('|')) {
      const parts = line
        .split('|')
        .map((p) => p.trim())
        .filter(Boolean);
      const explicitUrlIdx = parts.findIndex(
        (p) => /(?:youtube\.com|youtu\.be)/i.test(p) && Boolean(extractYouTubeVideoId(p)),
      );
      const urlIdx =
        explicitUrlIdx !== -1
          ? explicitUrlIdx
          : parts.findIndex((p) => Boolean(extractYouTubeVideoId(p)));
      if (urlIdx !== -1) {
        candidateUrl = parts[urlIdx];
        const metaParts = parts.filter((_, idx) => idx !== urlIdx);
        customTitle = metaParts[0] ?? '';
        customArtist = metaParts[1] ?? '';
      }
    } else {
      const urlMatch = line.match(
        /(https?:\/\/[^\s,]+|(?:www\.|music\.)?youtube\.com\/[^\s,]+|youtu\.be\/[^\s,]+)/i,
      );
      if (urlMatch?.[1]) {
        candidateUrl = urlMatch[1];
        const prefix = line
          .slice(0, urlMatch.index ?? 0)
          .replace(/[-–—,:]+$/g, '')
          .trim();
        if (prefix) {
          const dashSplit = prefix.split(/\s+-\s+/);
          customTitle = dashSplit[0]?.trim() ?? '';
          customArtist = dashSplit[1]?.trim() ?? '';
        }
      } else {
        candidateUrl = line.split(/[\s,]+/)[0] ?? '';
      }
    }

    const videoId = extractYouTubeVideoId(candidateUrl);
    if (!videoId || seenVideoIds.has(videoId)) continue;
    seenVideoIds.add(videoId);

    const title = clampString(customTitle || `YouTube Track (${videoId})`, 180);
    const artist = clampString(customArtist || 'YouTube Music', 120);
    const language = inferTrackLanguage(
      title,
      artist,
      defaultLanguage === 'auto' ? undefined : defaultLanguage,
    );
    const moods = inferTrackMoods(title, artist, fallbackMoods);

    results.push({
      id: `bulk-${videoId}-${i}`,
      videoId,
      title,
      artist,
      durationSec: 225,
      durationLabel: '3:45',
      thumbnail: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
      language,
      moods,
    });
  }

  return results;
}

/**
 * Normalizes fetched or pasted tracks for review & deduplication before batch import.
 */
export function prepareBulkImportTracks(
  incomingTracks: TrackItem[],
  existingThemeSongs: Array<{ videoId: string }>,
  languageMode: string,
  selectedMoods: MoodTag[],
  useAutoMoods: boolean,
): BulkImportDraftTrack[] {
  const existingVideoIds = new Set(existingThemeSongs.map((s) => s.videoId));
  const seenIncoming = new Set<string>();
  const drafts: BulkImportDraftTrack[] = [];

  for (let i = 0; i < incomingTracks.length; i++) {
    const t = incomingTracks[i];
    const videoId = extractYouTubeVideoId(t.videoId);
    if (!videoId || seenIncoming.has(videoId)) continue;
    seenIncoming.add(videoId);

    const isDuplicate = existingVideoIds.has(videoId);
    const title = clampString(t.title || `Track ${i + 1}`, 180);
    const artist = clampString(t.artist || 'YouTube Music', 120);
    const language =
      languageMode && languageMode !== 'auto'
        ? clampString(languageMode, 40)
        : clampString(t.language || inferTrackLanguage(title, artist), 40);

    const fallbackMoods = selectedMoods.length > 0 ? selectedMoods : (['relaxed'] as MoodTag[]);
    const moods = useAutoMoods
      ? Array.from(
          new Set<MoodTag>(
            t.moods && t.moods.length > 0
              ? t.moods.filter((m): m is MoodTag => VALID_MOODS.includes(m))
              : inferTrackMoods(title, artist, fallbackMoods),
          ),
        ).slice(0, 8)
      : fallbackMoods.slice(0, 8);

    const dur = parseDurationInput(t.durationLabel || t.durationSec);

    drafts.push({
      tempId: `${videoId}-${i}`,
      videoId,
      title,
      artist,
      durationSec: dur.durationSec,
      durationLabel: dur.durationLabel,
      thumbnail: clampString(t.thumbnail || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`, 500),
      language: language.length >= 2 ? language : 'Hindi',
      moods: moods.length > 0 ? moods : ['relaxed'],
      selected: !isDuplicate,
      isDuplicate,
    });
  }

  return drafts;
}

export function buildDefaultSeedThemes(builtInThemes: ThemeConfig[]): CatalogThemeEntry[] {
  return builtInThemes.map((theme, idx) =>
    sanitizeThemePayload({
      id: theme.id,
      slug: theme.slug,
      name: theme.name,
      hindiTitle: theme.hindiTitle,
      topKicker: theme.topKicker,
      subKicker: theme.subKicker,
      description: theme.description,
      sfxKind: theme.sfxKind,
      sfxEnglishLabel: theme.sfxEnglishLabel,
      sfxHindiLabel: theme.sfxHindiLabel,
      moods: theme.moods,
      bestTimePeriod: theme.bestTimePeriod,
      accentColor: theme.palette.accent,
      bgColor: theme.palette.bg,
      heroShadow: theme.palette.heroShadow,
      isBuiltIn: true,
      isBlocked: false,
      sortOrder: idx,
    }),
  );
}

/**
 * Merges static JSON catalog themes & songs into the playable public ThemeConfig list.
 */
export function mergePublicCatalog(
  builtInThemes: ThemeConfig[],
  catalogThemes: CatalogThemeEntry[],
  catalogSongs: CatalogSongEntry[],
): {
  themes: ThemeConfig[];
  isCatalogBacked: boolean;
} {
  const songsByTheme = new Map<string, TrackItem[]>();

  const activeSongs = [...catalogSongs]
    .filter((s) => !s.isBlocked)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  for (const song of activeSongs) {
    const list = songsByTheme.get(song.themeId) ?? [];
    list.push(songEntryToTrack(song));
    songsByTheme.set(song.themeId, list);
  }

  if (catalogThemes.length === 0) {
    return {
      themes: builtInThemes.map((t) => ({
        ...t,
        playlistBuckets: undefined,
        seedTracks: songsByTheme.get(t.id) ?? [],
      })),
      isCatalogBacked: false,
    };
  }

  const builtInById = new Map(builtInThemes.map((t) => [t.id, t]));

  const activeThemes = [...catalogThemes]
    .filter((t) => !t.isBlocked)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const mergedThemes = activeThemes.map((entry) => {
    const fallback = builtInById.get(entry.id);
    const themeSongs = songsByTheme.get(entry.id) ?? [];
    return themeEntryToConfig(entry, themeSongs, fallback);
  });

  return {
    themes:
      mergedThemes.length > 0
        ? mergedThemes
        : builtInThemes.map((t) => ({ ...t, playlistBuckets: undefined, seedTracks: [] })),
    isCatalogBacked: true,
  };
}
