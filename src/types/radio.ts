export type BuiltInThemeId =
  | 'salon-and-chill'
  | 'bus-and-safar'
  | 'truck-and-highway'
  | 'shaadi-and-baraat'
  | 'party-and-dance'
  | 'heartbreak-and-dard'
  | 'pyaar-and-romance'
  | '90s-and-purane-hits'
  | 'gym-and-josh'
  | 'desi-and-bhojpuri-tadka';

export type ThemeId = BuiltInThemeId | (string & {});

export type MoodTag =
  | 'happy'
  | 'romantic'
  | 'sad'
  | 'breakup'
  | 'party'
  | 'relaxed'
  | 'energetic'
  | 'flirty';

export type TimePeriod = 'morning' | 'workday' | 'evening' | 'lateNight';

export type AutoSwitchMode = 'smart-clock' | 'every-n-tracks' | 'mood-affinity';

export type SfxKind =
  | 'snip'
  | 'horn'
  | 'dholak'
  | 'whistle'
  | 'hammer'
  | 'radio'
  | 'ping';

export interface TrackItem {
  id: string;
  videoId: string;
  title: string;
  artist: string;
  durationSec: number;
  durationLabel: string;
  thumbnail?: string;
  directAudioUrl?: string;
  language?: string;
  moods?: MoodTag[];
}

export interface ThemePalette {
  bg: string;
  bgGradient: string;
  surface: string;
  surfaceElevated: string;
  border: string;
  textPrimary: string;
  textMuted: string;
  accent: string;
  accentText: string;
  heroShadow: string;
}

export interface ThemePlaylistBucket {
  id: string;
  label: string;
  language: string | 'all';
  mood: MoodTag | 'all';
  playlistUrl: string;
  playlistId: string;
  tracks: TrackItem[];
}

export type ArtworkMode = 'default' | 'svg' | 'image' | 'video';

export interface ThemeConfig {
  id: ThemeId;
  slug: string;
  routeAliases?: string[];
  name: string;
  hindiTitle: string;
  topKicker: string;
  subKicker: string;
  description: string;
  sfxKind: SfxKind;
  sfxHindiLabel: string;
  sfxEnglishLabel: string;
  moods: MoodTag[];
  bestTimePeriod: TimePeriod;
  defaultPlaylistUrl: string;
  defaultPlaylistId: string;
  palette: ThemePalette;
  iconId?: string;
  artworkMode?: ArtworkMode;
  artworkPresetId?: string;
  artworkUrl?: string;
  playlistBuckets?: ThemePlaylistBucket[];
  seedTracks: TrackItem[];
}

export interface ThemePlaylistSlot {
  slotKey: string;
  themeId: ThemeId;
  language: string | 'all';
  mood: MoodTag | 'all';
  playlistUrl: string;
  playlistId: string;
  playlistTitle?: string;
  tracks: TrackItem[];
  lastSyncedAt?: string;
  source?: 'youtube-api-v3' | 'yt-html' | 'yt-rss' | 'seed';
}

export interface ThemePagePlaylistConfig {
  themeId: ThemeId;
  slots: Record<string, ThemePlaylistSlot>;
  updatedAt?: string;
}

export interface ThemePlaylistOverride {
  themeId: ThemeId;
  playlistUrl: string;
  playlistId: string;
  playlistTitle?: string;
  tracks: TrackItem[];
  lastSyncedAt?: string;
  source?: 'youtube-api-v3' | 'yt-html' | 'yt-rss' | 'seed';
  slots?: Record<string, ThemePlaylistSlot>;
}

export interface ThemeSessionPreference {
  language: string | 'all';
  mood: MoodTag | 'all';
}

export interface UserStationSession {
  lastThemeId: ThemeId;
  byTheme: Partial<Record<ThemeId, ThemeSessionPreference>>;
}

export interface UserPreferences {
  autoSwitchEnabled: boolean;
  autoSwitchMode: AutoSwitchMode;
  tracksPerSwitch: number;
  preferredThemeIds: ThemeId[];
  selectedMoods: MoodTag[];
  timeSlots: Record<TimePeriod, ThemeId>;
  themeAffinities: Record<ThemeId, number>;
  shuffleEnabled: boolean;
  adFreeStrictMode: boolean;
}
