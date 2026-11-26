import type { ThemeConfig } from '../../types/radio';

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
  moods: ['happy', 'relaxed', 'romantic'],
  bestTimePeriod: 'morning',
  defaultPlaylistUrl: '',
  defaultPlaylistId: '',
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
  seedTracks: [],
};
