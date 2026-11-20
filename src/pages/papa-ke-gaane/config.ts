import type { ThemeConfig } from '../../types/radio';
import { PAPA_KE_GAANE_PLAYLIST_BUCKETS, PAPA_KE_GAANE_SEED_TRACKS } from './playlists';

export const papaKeGaaneConfig: ThemeConfig = {
  id: 'papa-ke-gaane',
  slug: 'papa-ke-gaane',
  routeAliases: ['papa ke gaane', 'papa'],
  name: 'Papa Ke Gaane',
  hindiTitle: 'पापा के गाने',
  topKicker: 'SUNDAY 7 AM • VINTAGE TAPE',
  subKicker: 'KISHORE, RAFI & GOLDEN ERA',
  description:
    'Warm analog transistor crackle, morning newspaper, and immortal Kishore Kumar & Rafi gems.',
  sfxKind: 'radio',
  sfxHindiLabel: 'रेडियो ट्यून',
  sfxEnglishLabel: 'RADIO STATIC',
  moods: ['nostalgia', 'morning'],
  bestTimePeriod: 'morning',
  defaultPlaylistUrl: PAPA_KE_GAANE_PLAYLIST_BUCKETS[0].playlistUrl,
  defaultPlaylistId: PAPA_KE_GAANE_PLAYLIST_BUCKETS[0].playlistId,
  palette: {
    bg: '#16130E',
    bgGradient: 'radial-gradient(circle at 50% 25%, rgba(234, 179, 8, 0.14), transparent 62%)',
    surface: '#211D15',
    surfaceElevated: '#2B251B',
    border: 'rgba(234, 179, 8, 0.24)',
    textPrimary: '#FEFCE8',
    textMuted: '#BEB49A',
    accent: '#EAB308',
    accentText: '#261D04',
    heroShadow: '#B45309',
  },
  playlistBuckets: PAPA_KE_GAANE_PLAYLIST_BUCKETS,
  seedTracks: PAPA_KE_GAANE_SEED_TRACKS,
};
