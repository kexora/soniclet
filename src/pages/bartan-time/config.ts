import type { ThemeConfig } from '../../types/radio';
import { BARTAN_TIME_PLAYLIST_BUCKETS, BARTAN_TIME_SEED_TRACKS } from './playlists';

export const bartanTimeConfig: ThemeConfig = {
  id: 'bartan-time',
  slug: 'bartan-time',
  routeAliases: ['bartan time', 'bartan'],
  name: 'Bartan Time',
  hindiTitle: 'बर्तन टाइम',
  topKicker: 'SUBAH 8 BAJE • KITCHEN EXPRESS',
  subKicker: 'CHAI, COOKER & CLASSIC HITS',
  description:
    'Steaming masala chai, pressure cooker whistles, and upbeat morning kitchen sing-alongs.',
  sfxKind: 'whistle',
  sfxHindiLabel: 'सीटी बजाओ',
  sfxEnglishLabel: 'COOKER WHISTLE',
  moods: ['morning', 'chill'],
  bestTimePeriod: 'morning',
  defaultPlaylistUrl: BARTAN_TIME_PLAYLIST_BUCKETS[0].playlistUrl,
  defaultPlaylistId: BARTAN_TIME_PLAYLIST_BUCKETS[0].playlistId,
  palette: {
    bg: '#0E1713',
    bgGradient: 'radial-gradient(circle at 50% 25%, rgba(52, 211, 153, 0.14), transparent 62%)',
    surface: '#15241D',
    surfaceElevated: '#1C3027',
    border: 'rgba(52, 211, 153, 0.24)',
    textPrimary: '#ECFDF5',
    textMuted: '#99B8AA',
    accent: '#34D399',
    accentText: '#052E1E',
    heroShadow: '#059669',
  },
  playlistBuckets: BARTAN_TIME_PLAYLIST_BUCKETS,
  seedTracks: BARTAN_TIME_SEED_TRACKS,
};
