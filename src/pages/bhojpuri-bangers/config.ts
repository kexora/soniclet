import type { ThemeConfig } from '../../types/radio';
import { BHOJPURI_PLAYLIST_BUCKETS, BHOJPURI_SEED_TRACKS } from './playlists';

export const bhojpuriBangersConfig: ThemeConfig = {
  id: 'bhojpuri-bangers',
  slug: 'bhojpuri-bangers',
  routeAliases: ['bhojpuri bangers', 'bhojpuri'],
  name: 'Bhojpuri Bangers',
  hindiTitle: 'भोजपुरी धमाका',
  topKicker: 'PATNA TO GORAKHPUR • FULL BASS',
  subKicker: 'STAGE & TRACTOR ANTHEMS',
  description: 'High-voltage dholak drops, vibrant stage energy, and iconic Purvanchal basslines.',
  sfxKind: 'dholak',
  sfxHindiLabel: 'ढोलक बीट',
  sfxEnglishLabel: 'DHOLAK DROP',
  moods: ['high-energy', 'desi-hustle'],
  bestTimePeriod: 'evening',
  defaultPlaylistUrl: BHOJPURI_PLAYLIST_BUCKETS[0].playlistUrl,
  defaultPlaylistId: BHOJPURI_PLAYLIST_BUCKETS[0].playlistId,
  palette: {
    bg: '#160B18',
    bgGradient: 'radial-gradient(circle at 50% 25%, rgba(244, 63, 94, 0.16), transparent 62%)',
    surface: '#221125',
    surfaceElevated: '#2D1731',
    border: 'rgba(244, 63, 94, 0.25)',
    textPrimary: '#FFF1F2',
    textMuted: '#C4A6C9',
    accent: '#FB7185',
    accentText: '#2A0712',
    heroShadow: '#E11D48',
  },
  playlistBuckets: BHOJPURI_PLAYLIST_BUCKETS,
  seedTracks: BHOJPURI_SEED_TRACKS,
};
