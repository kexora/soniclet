import type { MoodTag, TimePeriod, UserPreferences } from '../types/radio';
import { THEMES, THEME_MAP } from '../pages/routes';

export { THEMES, THEME_MAP };

export const MOOD_LABELS: Record<MoodTag, { label: string; subtitle: string }> = {
  happy: { label: 'Happy', subtitle: 'Feel-good smiles & upbeat joy' },
  romantic: { label: 'Romantic', subtitle: 'Love ballads & heartfelt melodies' },
  sad: { label: 'Sad', subtitle: 'Emotional & soul-stirring songs' },
  breakup: { label: 'Breakup', subtitle: 'Heartbreak & letting go anthems' },
  party: { label: 'Party', subtitle: 'Dance floor bangers & dholak hits' },
  relaxed: { label: 'Relaxed', subtitle: 'Calm, peaceful & easy listening' },
  energetic: { label: 'Energetic', subtitle: 'High-voltage pump & unstoppable beats' },
  flirty: { label: 'Flirty & Fun', subtitle: 'Playful teasing & cheeky charm' },
};

export const TIME_PERIOD_LABELS: Record<TimePeriod, { label: string; window: string }> = {
  morning: { label: 'Morning', window: '06:00 – 11:59' },
  workday: { label: 'Workday', window: '12:00 – 17:59' },
  evening: { label: 'Evening', window: '18:00 – 21:59' },
  lateNight: { label: 'Late Night', window: '22:00 – 05:59' },
};

export const DEFAULT_PREFERENCES: UserPreferences = {
  autoSwitchEnabled: false,
  autoSwitchMode: 'every-n-tracks',
  tracksPerSwitch: 3,
  preferredThemeIds: THEMES.map((t) => t.id),
  selectedMoods: ['happy', 'romantic', 'relaxed'],
  timeSlots: {
    morning: 'papa-ke-gaane',
    workday: 'corporate-majdoor',
    evening: 'deluxe-salon',
    lateNight: 'bus-driver',
  },
  themeAffinities: {
    'deluxe-salon': 6,
    'bus-driver': 9,
    'bhojpuri-bangers': 5,
    'bartan-time': 5,
    'raju-mistri': 5,
    'papa-ke-gaane': 7,
    'corporate-majdoor': 8,
  },
  shuffleEnabled: true,
  adFreeStrictMode: true,
};
