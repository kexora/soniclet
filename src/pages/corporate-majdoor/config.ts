import type { ThemeConfig } from '../../types/radio';
import {
  CORPORATE_MAJDOOR_PLAYLIST_BUCKETS,
  CORPORATE_MAJDOOR_SEED_TRACKS,
} from './playlists';

export const corporateMajdoorConfig: ThemeConfig = {
  id: 'corporate-majdoor',
  slug: 'corporate-majdoor',
  routeAliases: ['corporate majdoor', 'corporate'],
  name: 'Corporate Majdoor',
  hindiTitle: 'कॉर्पोरेट मज़दूर',
  topKicker: 'SPRINT 42 • EOD DEADLINE',
  subKicker: 'LATE NIGHT SLACK & LOFI',
  description:
    'Dark-mode terminal glow, cold brew refills, and soothing Bollywood lo-fi for late deploys.',
  sfxKind: 'ping',
  sfxHindiLabel: 'स्लैक पिंग',
  sfxEnglishLabel: 'MEETING PING',
  moods: ['focus', 'chill'],
  bestTimePeriod: 'workday',
  defaultPlaylistUrl: CORPORATE_MAJDOOR_PLAYLIST_BUCKETS[0].playlistUrl,
  defaultPlaylistId: CORPORATE_MAJDOOR_PLAYLIST_BUCKETS[0].playlistId,
  palette: {
    bg: '#0C111D',
    bgGradient: 'radial-gradient(circle at 50% 25%, rgba(129, 140, 248, 0.15), transparent 62%)',
    surface: '#141B2D',
    surfaceElevated: '#1C253D',
    border: 'rgba(129, 140, 248, 0.24)',
    textPrimary: '#EEF2FF',
    textMuted: '#9BA6C4',
    accent: '#818CF8',
    accentText: '#111633',
    heroShadow: '#4F46E5',
  },
  playlistBuckets: CORPORATE_MAJDOOR_PLAYLIST_BUCKETS,
  seedTracks: CORPORATE_MAJDOOR_SEED_TRACKS,
};
