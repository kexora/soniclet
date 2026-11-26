import type { ThemeConfig } from '../../types/radio';

export const deluxeSalonConfig: ThemeConfig = {
  id: 'deluxe-salon',
  slug: 'deluxe-salon',
  routeAliases: ['delux-saloon', 'delux saloon', 'deluxe salon', 'delux-salon', 'deluxe-saloon'],
  name: 'Deluxe Salon',
  hindiTitle: 'डिलक्स सैलून',
  topKicker: 'CHAIR NO. 04 • AC WAITING',
  subKicker: 'TRIM, FADE & 90s ROMANCE',
  description:
    'Mirror lights, talcum powder mist, and timeless Kumar Sanu & Udit Narayan salon classics.',
  sfxKind: 'snip',
  sfxHindiLabel: 'कैंची कट',
  sfxEnglishLabel: 'SNIP & SPRAY',
  moods: ['romantic', 'happy', 'party', 'energetic', 'relaxed', 'flirty', 'sad'],
  bestTimePeriod: 'evening',
  defaultPlaylistUrl: '',
  defaultPlaylistId: '',
  palette: {
    bg: '#0E1418',
    bgGradient: 'radial-gradient(circle at 50% 25%, rgba(56, 189, 248, 0.14), transparent 62%)',
    surface: '#162026',
    surfaceElevated: '#1D2931',
    border: 'rgba(148, 163, 184, 0.22)',
    textPrimary: '#F8FAFC',
    textMuted: '#94A3B8',
    accent: '#38BDF8',
    accentText: '#082F49',
    heroShadow: '#0284C7',
  },
  seedTracks: [],
};
