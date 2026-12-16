import type { ArtworkMode, MoodTag, SfxKind, TimePeriod } from './radio';

export interface CatalogThemeEntry {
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

/**
 * Compact 1-file-per-category song JSON format stored in
 * `public/catalog/songs/<slug>.json`.
 * Designed to stay lightweight, readable, and easy to edit or AI copy-paste.
 */
export interface CompactCatalogSong {
  videoId: string;
  title: string;
  artist: string;
  language: string;
  moods: MoodTag[];
  duration: string;
  thumbnail?: string;
  isBlocked?: boolean;
}

/**
 * Normalized runtime/admin song record hydrated from a category's JSON file.
 */
export interface CatalogSongEntry {
  id: string;
  themeId: string;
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

export interface ThemeFormInput {
  id?: string;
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
  isBuiltIn?: boolean;
  isBlocked: boolean;
  sortOrder: number;
  iconId?: string;
  artworkMode?: ArtworkMode;
  artworkPresetId?: string;
  artworkUrl?: string;
}

export interface SongFormInput {
  id?: string;
  themeId: string;
  videoId: string;
  title: string;
  artist: string;
  language: string;
  moods: MoodTag[];
  durationSec: number;
  durationLabel: string;
  thumbnail?: string;
  isBlocked: boolean;
  sortOrder: number;
}
