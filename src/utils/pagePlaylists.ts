import type {
  MoodTag,
  ThemeConfig,
  ThemeId,
  ThemePagePlaylistConfig,
  ThemePlaylistBucket,
  ThemePlaylistOverride,
  ThemePlaylistSlot,
  TrackItem,
} from '../types/radio';
import { inferTrackLanguage, inferTrackMoods } from './playlistParser';

export function buildPlaylistSlotKey(language: string | 'all', mood: MoodTag | 'all'): string {
  const cleanLang = language.trim() || 'all';
  const normalizedLang = cleanLang.toLowerCase() === 'all' ? 'all' : cleanLang;
  return `${normalizedLang}::${mood}`;
}

export function pageStorageKey(themeId: ThemeId): string {
  return `soniclet-page-playlists-${themeId}-v1`;
}

export function loadLocalPagePlaylistConfig(themeId: ThemeId): ThemePagePlaylistConfig {
  if (typeof window === 'undefined') {
    return { themeId, slots: {} };
  }
  try {
    const raw = window.localStorage.getItem(pageStorageKey(themeId));
    if (!raw) return { themeId, slots: {} };
    const parsed = JSON.parse(raw) as Partial<ThemePagePlaylistConfig>;
    return {
      themeId,
      slots: parsed.slots && typeof parsed.slots === 'object' ? parsed.slots : {},
      updatedAt: parsed.updatedAt,
    };
  } catch {
    return { themeId, slots: {} };
  }
}

export function saveLocalPagePlaylistConfig(config: ThemePagePlaylistConfig): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(pageStorageKey(config.themeId), JSON.stringify(config));
  } catch {
    // Ignore quota errors
  }
}

export function clearLocalPagePlaylistConfig(themeId: ThemeId): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(pageStorageKey(themeId));
  } catch {
    // Ignore
  }
}

/**
 * Normalizes a track with explicit slot language/mood metadata when synced into a dedicated slot.
 */
export function tagTrackForSlot(
  track: TrackItem,
  slotLanguage: string | 'all',
  slotMood: MoodTag | 'all',
  fallbackMoods: MoodTag[],
): TrackItem {
  const language =
    slotLanguage !== 'all'
      ? slotLanguage
      : track.language?.trim() || inferTrackLanguage(track.title, track.artist);
  const existingMoods =
    track.moods && track.moods.length > 0
      ? track.moods
      : inferTrackMoods(track.title, track.artist, fallbackMoods);
  const moods =
    slotMood !== 'all'
      ? Array.from(new Set<MoodTag>([slotMood, ...existingMoods]))
      : existingMoods;

  return {
    ...track,
    language,
    moods,
  };
}

/**
 * Merges a theme page's built-in playlist buckets with custom saved (Language x Mood) slots.
 * Custom saved slots replace any built-in bucket sharing the same slotKey and preserve all other buckets.
 */
export function resolveThemeEffectivePlaylist(
  theme: ThemeConfig,
  pageConfig?: ThemePagePlaylistConfig,
): {
  tracks: TrackItem[];
  customSlots: ThemePlaylistSlot[];
  builtInBuckets: ThemePlaylistBucket[];
  activeLabel: string;
} {
  const builtInBuckets = theme.playlistBuckets ?? [];
  const customSlotMap = pageConfig?.slots ?? {};
  const customSlots = Object.values(customSlotMap);

  const trackByVideoId = new Map<string, TrackItem>();

  const pushTrack = (t: TrackItem) => {
    const existing = trackByVideoId.get(t.videoId);
    if (!existing) {
      trackByVideoId.set(t.videoId, t);
      return;
    }
    const mergedMoods = Array.from(
      new Set<MoodTag>([...(existing.moods ?? []), ...(t.moods ?? [])]),
    );
    trackByVideoId.set(t.videoId, {
      ...existing,
      ...t,
      moods: mergedMoods.length > 0 ? mergedMoods : existing.moods,
    });
  };

  // First add built-in buckets whose slotKey hasn't been overridden by a custom slot
  if (builtInBuckets.length > 0) {
    for (const bucket of builtInBuckets) {
      const key = buildPlaylistSlotKey(bucket.language, bucket.mood);
      if (customSlotMap[key]) continue;
      for (const track of bucket.tracks) {
        pushTrack(tagTrackForSlot(track, bucket.language, bucket.mood, theme.moods));
      }
    }
  } else if (!customSlotMap['all::all']) {
    for (const track of theme.seedTracks) {
      pushTrack(track);
    }
  }

  // Next merge all custom saved slots (later/custom slots win & add tagged tracks)
  for (const slot of customSlots) {
    for (const track of slot.tracks) {
      pushTrack(tagTrackForSlot(track, slot.language, slot.mood, theme.moods));
    }
  }

  const tracks = Array.from(trackByVideoId.values());
  const activeLabel =
    customSlots.length === 1
      ? customSlots[0].playlistTitle || `${theme.name} Custom Mix`
      : customSlots.length > 1
        ? `${theme.name} (${customSlots.length} custom slots)`
        : `${theme.name} YT Music`;

  return {
    tracks: tracks.length > 0 ? tracks : theme.seedTracks,
    customSlots,
    builtInBuckets,
    activeLabel,
  };
}

export function buildPlaylistOverrideMap(
  themes: ThemeConfig[],
  configsByTheme: Partial<Record<ThemeId, ThemePagePlaylistConfig>>,
): Partial<Record<ThemeId, ThemePlaylistOverride>> {
  const result: Partial<Record<ThemeId, ThemePlaylistOverride>> = {};
  for (const theme of themes) {
    const cfg = configsByTheme[theme.id];
    if (!cfg || Object.keys(cfg.slots).length === 0) continue;
    const resolved = resolveThemeEffectivePlaylist(theme, cfg);
    const firstSlot = resolved.customSlots[0];
    result[theme.id] = {
      themeId: theme.id,
      playlistUrl: firstSlot?.playlistUrl ?? theme.defaultPlaylistUrl,
      playlistId: firstSlot?.playlistId ?? theme.defaultPlaylistId,
      playlistTitle: resolved.activeLabel,
      tracks: resolved.tracks,
      lastSyncedAt: cfg.updatedAt ?? firstSlot?.lastSyncedAt,
      source: firstSlot?.source ?? 'yt-html',
      slots: cfg.slots,
    };
  }
  return result;
}
