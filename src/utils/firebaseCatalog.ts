import type {
  FirestorePresenceDoc,
  FirestoreSongDoc,
  FirestoreThemeDoc,
  SongFormInput,
  ThemeFormInput,
} from '../types/firebase';
import type {
  MoodTag,
  SfxKind,
  ThemeConfig,
  ThemePalette,
  TimePeriod,
  TrackItem,
} from '../types/radio';
import { formatDurationSeconds, inferTrackLanguage, inferTrackMoods } from './playlistParser';

// Blueprint-synchronized constants (verbatim match with firebase-blueprint.json & firestore.rules)
export const VALID_MOODS: readonly MoodTag[] = [
  'night-drive',
  'nostalgia',
  'chill',
  'high-energy',
  'morning',
  'focus',
  'desi-hustle',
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

export const SLUG_ID_REGEX = /^[a-z0-9-]+$/;
export const DOC_ID_REGEX = /^[a-zA-Z0-9_-]+$/;
export const HEX_COLOR_REGEX = /^#[0-9a-fA-F]{6}$/;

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
    // Fall through to raw ID validation
  }

  if (/^[a-zA-Z0-9_-]{6,32}$/.test(trimmed)) {
    return trimmed;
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

export function sanitizeThemePayload(
  input: ThemeFormInput,
  adminUid: string,
): Omit<FirestoreThemeDoc, 'createdAt' | 'updatedAt'> {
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
  ).slice(0, 7);
  if (moods.length === 0) moods.push('chill');

  const sfxKind = VALID_SFX_KINDS.includes(input.sfxKind) ? input.sfxKind : 'horn';
  const bestTimePeriod = VALID_TIME_PERIODS.includes(input.bestTimePeriod)
    ? input.bestTimePeriod
    : 'evening';

  const accentColor = HEX_COLOR_REGEX.test(input.accentColor) ? input.accentColor : '#F59E0B';
  const bgColor = HEX_COLOR_REGEX.test(input.bgColor) ? input.bgColor : '#120E0B';
  const heroShadow = HEX_COLOR_REGEX.test(input.heroShadow) ? input.heroShadow : accentColor;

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
    createdBy: clampString(adminUid, 128),
  };
}

export function sanitizeSongPayload(
  input: SongFormInput,
  adminUid: string,
): Omit<FirestoreSongDoc, 'createdAt' | 'updatedAt'> {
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
  ).slice(0, 7);
  if (moods.length === 0) moods.push('chill');

  const parsedDur = parseDurationInput(input.durationLabel || input.durationSec);
  const rawId =
    input.id && DOC_ID_REGEX.test(input.id)
      ? input.id.slice(0, 128)
      : `${themeId}_${videoId}_${Date.now().toString(36)}`.slice(0, 128);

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
    createdBy: clampString(adminUid, 128),
  };
}

export function firestoreThemeToConfig(
  doc: FirestoreThemeDoc,
  songsForTheme: TrackItem[],
  builtInFallback?: ThemeConfig,
): ThemeConfig {
  const palette = builtInFallback
    ? {
        ...builtInFallback.palette,
        bg: doc.bgColor,
        accent: doc.accentColor,
        heroShadow: doc.heroShadow,
        accentText: buildThemePaletteFromColors(doc.bgColor, doc.accentColor, doc.heroShadow)
          .accentText,
      }
    : buildThemePaletteFromColors(doc.bgColor, doc.accentColor, doc.heroShadow);

  return {
    id: doc.id,
    slug: doc.slug,
    routeAliases: builtInFallback?.routeAliases,
    name: doc.name,
    hindiTitle: doc.hindiTitle,
    topKicker: doc.topKicker,
    subKicker: doc.subKicker,
    description: doc.description,
    sfxKind: doc.sfxKind,
    sfxHindiLabel: doc.sfxHindiLabel,
    sfxEnglishLabel: doc.sfxEnglishLabel,
    moods: doc.moods,
    bestTimePeriod: doc.bestTimePeriod,
    defaultPlaylistUrl: builtInFallback?.defaultPlaylistUrl ?? '',
    defaultPlaylistId: builtInFallback?.defaultPlaylistId ?? '',
    palette,
    // When backed by Firestore songs, replace built-in buckets with live Firestore tracks
    playlistBuckets: undefined,
    seedTracks: songsForTheme,
  };
}

export function firestoreSongToTrack(doc: FirestoreSongDoc): TrackItem {
  return {
    id: doc.id,
    videoId: doc.videoId,
    title: doc.title,
    artist: doc.artist,
    durationSec: doc.durationSec,
    durationLabel: doc.durationLabel,
    thumbnail: doc.thumbnail || `https://i.ytimg.com/vi/${doc.videoId}/hqdefault.jpg`,
    language: doc.language,
    moods: doc.moods,
  };
}

/**
 * Extracts all unique built-in songs across a built-in ThemeConfig (buckets + seedTracks)
 * preserving explicit language and mood tags for clean Firestore seeding.
 */
export function extractBuiltInSongsForTheme(
  theme: ThemeConfig,
  adminUid: string,
): Array<Omit<FirestoreSongDoc, 'createdAt' | 'updatedAt'>> {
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
  const results: Array<Omit<FirestoreSongDoc, 'createdAt' | 'updatedAt'>> = [];
  for (const track of byVideo.values()) {
    const safeId = `${theme.id}_${track.videoId}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
    results.push(
      sanitizeSongPayload(
        {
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
        },
        adminUid,
      ),
    );
    idx += 1;
  }

  return results;
}

export function buildDefaultSeedThemes(
  builtInThemes: ThemeConfig[],
  adminUid: string,
): Array<Omit<FirestoreThemeDoc, 'createdAt' | 'updatedAt'>> {
  return builtInThemes.map((theme, idx) =>
    sanitizeThemePayload(
      {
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
      },
      adminUid,
    ),
  );
}

/**
 * Merges live Firestore themes & songs into the playable public ThemeConfig list.
 * - If Firestore has synced themes, Firestore is the authoritative source (blocked themes & songs are excluded!).
 * - Before first Firestore seed (0 themes in Firestore), falls back gracefully to built-in themes.
 */
export function mergePublicCatalog(
  builtInThemes: ThemeConfig[],
  firestoreThemes: FirestoreThemeDoc[],
  firestoreSongs: FirestoreSongDoc[],
): {
  themes: ThemeConfig[];
  isFirebaseBacked: boolean;
} {
  if (firestoreThemes.length === 0) {
    return { themes: builtInThemes, isFirebaseBacked: false };
  }

  const builtInById = new Map(builtInThemes.map((t) => [t.id, t]));
  const songsByTheme = new Map<string, TrackItem[]>();

  const activeSongs = [...firestoreSongs]
    .filter((s) => !s.isBlocked)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  for (const song of activeSongs) {
    const list = songsByTheme.get(song.themeId) ?? [];
    list.push(firestoreSongToTrack(song));
    songsByTheme.set(song.themeId, list);
  }

  const activeThemes = [...firestoreThemes]
    .filter((t) => !t.isBlocked)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const mergedThemes = activeThemes.map((doc) => {
    const fallback = builtInById.get(doc.id);
    const themeSongs = songsByTheme.get(doc.id) ?? [];
    return firestoreThemeToConfig(doc, themeSongs, fallback);
  });

  return {
    themes: mergedThemes.length > 0 ? mergedThemes : builtInThemes,
    isFirebaseBacked: true,
  };
}

/**
 * Aggregates active listener sessions per theme using a sliding freshness window (default 55s).
 */
export function aggregateActivePresence(
  sessions: Array<{
    sessionId: string;
    themeId: string;
    isActive: boolean;
    updatedAtMs: number;
  }>,
  nowMs: number,
  ttlMs = 55_000,
): {
  countsByTheme: Record<string, number>;
  totalListeners: number;
  activeSessions: number;
} {
  const countsByTheme: Record<string, number> = {};
  let totalListeners = 0;

  for (const session of sessions) {
    if (!session.isActive) continue;
    if (session.updatedAtMs > 0 && nowMs - session.updatedAtMs > ttlMs) continue;
    countsByTheme[session.themeId] = (countsByTheme[session.themeId] ?? 0) + 1;
    totalListeners += 1;
  }

  return {
    countsByTheme,
    totalListeners,
    activeSessions: totalListeners,
  };
}

export function presenceDocToMillis(doc: FirestorePresenceDoc): number {
  const ts = doc.updatedAt;
  if (!ts) return Date.now();
  if (typeof ts.toMillis === 'function') return ts.toMillis();
  return Date.now();
}
