import type { FirestoreSongDoc, FirestoreThemeDoc } from '../types/firebase';
import type { ArtworkMode, MoodTag, SfxKind, ThemeConfig, TimePeriod } from '../types/radio';
import { mergePublicCatalog, VALID_MOODS } from '../utils/firebaseCatalog';
import themesData from './themes.json';
import ninetiesDanceSongs from './90s-dance/songs.json';
import bartanTimeSongs from './bartan-time/songs.json';
import bhojpuriBangersSongs from './bhojpuri-bangers/songs.json';
import busDriverSongs from './bus-driver/songs.json';
import corporateMajdoorSongs from './corporate-majdoor/songs.json';
import deluxeSalonSongs from './deluxe-salon/songs.json';
import papaKeGaaneSongs from './papa-ke-gaane/songs.json';
import rajuMistriSongs from './raju-mistri/songs.json';

export interface LocalThemeEntry {
  id: string;
  slug: string;
  name: string;
  hindiTitle: string;
  topKicker: string;
  subKicker: string;
  description: string;
  sfxKind: SfxKind;
  sfxEnglishLabel: string;
  sfxHindiLabel: string;
  moods: MoodTag[];
  bestTimePeriod: TimePeriod;
  accentColor: string;
  bgColor: string;
  heroShadow: string;
  isBuiltIn: boolean;
  isBlocked: boolean;
  sortOrder: number;
  iconId?: string;
  artworkMode?: ArtworkMode;
  artworkPresetId?: string;
  artworkUrl?: string;
}

export interface LocalSongEntry {
  id: string;
  videoId: string;
  title: string;
  artist: string;
  language: string;
  moods: MoodTag[];
  durationSec: number;
  durationLabel: string;
  thumbnail: string;
  isBlocked: boolean;
  sortOrder: number;
}

const VALID_MOOD_SET = new Set<string>(VALID_MOODS);

function normalizeMoods(rawMoods: readonly string[], fallback: MoodTag = 'relaxed'): MoodTag[] {
  const valid = Array.from(
    new Set(rawMoods.filter((m): m is MoodTag => VALID_MOOD_SET.has(m))),
  );
  return valid.length > 0 ? valid : [fallback];
}

/**
 * Single-file song registry mapped by theme subfolder (`src/songs/<theme-slug>/songs.json`).
 * Add or edit songs inside each theme's `songs.json` file to update that station immediately.
 */
export const LOCAL_SONGS_BY_THEME: Record<string, LocalSongEntry[]> = {
  'deluxe-salon': deluxeSalonSongs as LocalSongEntry[],
  'bus-driver': busDriverSongs as LocalSongEntry[],
  'bhojpuri-bangers': bhojpuriBangersSongs as LocalSongEntry[],
  '90s-dance': ninetiesDanceSongs as LocalSongEntry[],
  'bartan-time': bartanTimeSongs as LocalSongEntry[],
  'raju-mistri': rajuMistriSongs as LocalSongEntry[],
  'papa-ke-gaane': papaKeGaaneSongs as LocalSongEntry[],
  'corporate-majdoor': corporateMajdoorSongs as LocalSongEntry[],
};

export const LOCAL_THEMES: FirestoreThemeDoc[] = (themesData as LocalThemeEntry[]).map((theme) => ({
  id: theme.id,
  slug: theme.slug || theme.id,
  name: theme.name,
  hindiTitle: theme.hindiTitle || theme.name,
  topKicker: theme.topKicker ?? '',
  subKicker: theme.subKicker ?? '',
  description: theme.description ?? '',
  sfxKind: theme.sfxKind,
  sfxEnglishLabel: theme.sfxEnglishLabel,
  sfxHindiLabel: theme.sfxHindiLabel,
  moods: normalizeMoods(theme.moods, 'happy'),
  bestTimePeriod: theme.bestTimePeriod,
  accentColor: theme.accentColor,
  bgColor: theme.bgColor,
  heroShadow: theme.heroShadow,
  isBuiltIn: Boolean(theme.isBuiltIn),
  isBlocked: Boolean(theme.isBlocked),
  sortOrder: theme.sortOrder,
  iconId: theme.iconId ?? '',
  artworkMode: theme.artworkMode ?? 'default',
  artworkPresetId: theme.artworkPresetId ?? '',
  artworkUrl: theme.artworkUrl ?? '',
  createdBy: 'local-catalog',
}));

export const LOCAL_SONGS: FirestoreSongDoc[] = Object.entries(LOCAL_SONGS_BY_THEME).flatMap(
  ([themeId, songs]) =>
    songs.map((song, idx) => ({
      id: song.id || `${themeId}_${song.videoId}_${idx}`,
      themeId,
      videoId: song.videoId,
      title: song.title,
      artist: song.artist || 'Soniclet Selection',
      language: song.language || 'Hindi',
      moods: normalizeMoods(song.moods, 'relaxed'),
      durationSec: song.durationSec ?? 225,
      durationLabel: song.durationLabel || '3:45',
      thumbnail: song.thumbnail || `https://i.ytimg.com/vi/${song.videoId}/hqdefault.jpg`,
      isBlocked: Boolean(song.isBlocked),
      sortOrder: typeof song.sortOrder === 'number' ? song.sortOrder : idx,
      createdBy: 'local-catalog',
    })),
);

/**
 * Resolves all playable public themes and songs directly from `src/songs/`.
 */
export function getLocalCatalogThemes(builtInThemes: ThemeConfig[]): ThemeConfig[] {
  return mergePublicCatalog(builtInThemes, LOCAL_THEMES, LOCAL_SONGS).themes;
}
