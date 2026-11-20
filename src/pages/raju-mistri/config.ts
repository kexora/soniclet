import type { ThemeConfig } from '../../types/radio';
import { RAJU_MISTRI_PLAYLIST_BUCKETS, RAJU_MISTRI_SEED_TRACKS } from './playlists';

export const rajuMistriConfig: ThemeConfig = {
  id: 'raju-mistri',
  slug: 'raju-mistri',
  routeAliases: ['raju mistri', 'mistri'],
  name: 'Raju Mistri',
  hindiTitle: 'राजू मिस्त्री',
  topKicker: 'SITE NO. 12 • LINTEL DAY',
  subKicker: 'CEMENT, CHAI & DESI BEATS',
  description:
    'Bluetooth speaker hanging on the scaffold, midday chai breaks, and relentless desi groove.',
  sfxKind: 'hammer',
  sfxHindiLabel: 'थपाकी मार',
  sfxEnglishLabel: 'HAMMER TAP',
  moods: ['desi-hustle', 'high-energy'],
  bestTimePeriod: 'workday',
  defaultPlaylistUrl: RAJU_MISTRI_PLAYLIST_BUCKETS[0].playlistUrl,
  defaultPlaylistId: RAJU_MISTRI_PLAYLIST_BUCKETS[0].playlistId,
  palette: {
    bg: '#1A1109',
    bgGradient: 'radial-gradient(circle at 50% 25%, rgba(251, 146, 60, 0.16), transparent 62%)',
    surface: '#26190D',
    surfaceElevated: '#312012',
    border: 'rgba(251, 146, 60, 0.25)',
    textPrimary: '#FFF7ED',
    textMuted: '#C7A98F',
    accent: '#FB923C',
    accentText: '#2A1203',
    heroShadow: '#EA580C',
  },
  playlistBuckets: RAJU_MISTRI_PLAYLIST_BUCKETS,
  seedTracks: RAJU_MISTRI_SEED_TRACKS,
};
