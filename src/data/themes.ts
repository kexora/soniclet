import type { MoodTag, TimePeriod, UserPreferences } from '../types/radio';
import { THEMES, THEME_MAP } from '../pages/routes';

export { THEMES, THEME_MAP };

export const MOOD_LABELS: Record<MoodTag, { label: string; subtitle: string }> = {
  'night-drive': { label: 'Night Drive', subtitle: 'Highway cruising & 90s nostalgia' },
  nostalgia: { label: 'Nostalgia', subtitle: 'Old-school tape & golden melodies' },
  chill: { label: 'Chill & Grooming', subtitle: 'Easy acoustic & salon vibes' },
  'high-energy': { label: 'High Energy', subtitle: 'Full bass, dholak & party anthems' },
  morning: { label: 'Morning Routine', subtitle: 'Chai, kitchen & fresh starts' },
  focus: { label: 'Deep Focus', subtitle: 'Late-night sprint & lo-fi beats' },
  'desi-hustle': { label: 'Desi Hustle', subtitle: 'Site work & unstoppable grind' },
};

export const TIME_PERIOD_LABELS: Record<TimePeriod, { label: string; window: string }> = {
  morning: { label: 'Morning', window: '06:00 – 11:59' },
  workday: { label: 'Workday', window: '12:00 – 17:59' },
  evening: { label: 'Evening', window: '18:00 – 21:59' },
  lateNight: { label: 'Late Night', window: '22:00 – 05:59' },
};

export const DEFAULT_PREFERENCES: UserPreferences = {
  autoSwitchEnabled: true,
  autoSwitchMode: 'every-n-tracks',
  tracksPerSwitch: 3,
  preferredThemeIds: THEMES.map((t) => t.id),
  selectedMoods: ['night-drive', 'nostalgia', 'focus'],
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
  shuffleEnabled: false,
  adFreeStrictMode: true,
};
