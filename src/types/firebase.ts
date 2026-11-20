import type { Timestamp } from 'firebase/firestore';
import type { MoodTag, SfxKind, TimePeriod } from './radio';

export interface FirestoreAdminUser {
  uid: string;
  email: string;
  displayName: string;
  role: 'superadmin' | 'admin';
  isActive: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface FirestoreThemeDoc {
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
  createdBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface FirestoreSongDoc {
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
  createdBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface FirestorePresenceDoc {
  sessionId: string;
  themeId: string;
  isActive: boolean;
  isPlaying: boolean;
  updatedAt?: Timestamp | null;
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
