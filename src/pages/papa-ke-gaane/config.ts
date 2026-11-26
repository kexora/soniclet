import type { ThemeConfig } from '../../types/radio';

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
  moods: ['relaxed', 'romantic', 'happy', 'sad'],
  bestTimePeriod: 'morning',
  defaultPlaylistUrl: '',
  defaultPlaylistId: '',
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
  seedTracks: [],
};
