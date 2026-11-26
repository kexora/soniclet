import type { ThemeConfig } from '../../types/radio';

export const busDriverConfig: ThemeConfig = {
  id: 'bus-driver',
  slug: 'bus-driver',
  routeAliases: ['bus driver', 'busdriver'],
  name: 'Bus Driver',
  hindiTitle: 'बस ड्राइवर',
  topKicker: '97 MUMBAI TO DELHI • NON-STOP',
  subKicker: 'ALL NIGHT ON NH 48',
  description:
    'High-beam highway cruising, warm cabin radio, and non-stop 90s Bollywood road anthems.',
  sfxKind: 'horn',
  sfxHindiLabel: 'हॉर्न ओके प्लीज़',
  sfxEnglishLabel: 'HORN OK PLEASE',
  moods: ['romantic', 'sad', 'breakup', 'relaxed', 'happy'],
  bestTimePeriod: 'lateNight',
  defaultPlaylistUrl: '',
  defaultPlaylistId: '',
  palette: {
    bg: '#130D09',
    bgGradient: 'radial-gradient(circle at 50% 25%, rgba(245, 158, 11, 0.13), transparent 65%)',
    surface: '#1D140E',
    surfaceElevated: '#261A12',
    border: 'rgba(245, 158, 11, 0.24)',
    textPrimary: '#FFF7ED',
    textMuted: '#B8A08E',
    accent: '#F59E0B',
    accentText: '#1C1108',
    heroShadow: '#DC2626',
  },
  seedTracks: [],
};
