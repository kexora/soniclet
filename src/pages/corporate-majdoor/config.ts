import type { ThemeConfig } from '../../types/radio';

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
  moods: ['relaxed', 'sad', 'breakup'],
  bestTimePeriod: 'workday',
  defaultPlaylistUrl: '',
  defaultPlaylistId: '',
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
  seedTracks: [],
};
