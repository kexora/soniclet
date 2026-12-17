import type { MoodTag, ThemeId, ThemeSessionPreference, UserStationSession } from '../types/radio';

export const USER_SESSION_STORAGE_KEY = 'soniclet-user-session-v1';
export const LEGACY_ACTIVE_THEME_KEY = 'desi-radio-active-theme-v1';

const VALID_THEME_IDS: ThemeId[] = [
  'salon-and-chill',
  'bus-and-safar',
  'truck-and-highway',
  'shaadi-and-baraat',
  'party-and-dance',
  'heartbreak-and-dard',
  'pyaar-and-romance',
  '90s-and-purane-hits',
  'gym-and-josh',
  'desi-and-bhojpuri-tadka',
];

const VALID_MOODS = new Set<MoodTag>([
  'happy',
  'romantic',
  'sad',
  'breakup',
  'party',
  'relaxed',
  'energetic',
  'flirty',
]);

export function isValidThemeId(value: string | null | undefined): value is ThemeId {
  if (!value) return false;
  return VALID_THEME_IDS.includes(value as ThemeId) || /^[a-z0-9-]{2,64}$/.test(value);
}

export function normalizeStoredMood(value: unknown): MoodTag | 'all' {
  if (typeof value === 'string' && VALID_MOODS.has(value as MoodTag)) {
    return value as MoodTag;
  }
  return 'all';
}

export function normalizeStoredLanguage(value: unknown): string | 'all' {
  if (typeof value === 'string' && value.trim().length > 0 && value.toLowerCase() !== 'all') {
    return value.trim();
  }
  return 'all';
}

export function loadUserStationSession(): UserStationSession {
  const fallback: UserStationSession = {
    lastThemeId: 'salon-and-chill',
    byTheme: {},
  };

  if (typeof window === 'undefined') return fallback;

  try {
    const raw = window.localStorage.getItem(USER_SESSION_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<UserStationSession>;
      const lastThemeId = isValidThemeId(parsed.lastThemeId) ? parsed.lastThemeId : 'salon-and-chill';
      const byTheme: Partial<Record<ThemeId, ThemeSessionPreference>> = {};

      if (parsed.byTheme && typeof parsed.byTheme === 'object') {
        for (const [k, pref] of Object.entries(parsed.byTheme)) {
          if (!isValidThemeId(k) || !pref || typeof pref !== 'object') continue;
          byTheme[k] = {
            language: normalizeStoredLanguage((pref as ThemeSessionPreference).language),
            mood: normalizeStoredMood((pref as ThemeSessionPreference).mood),
          };
        }
      }

      return { lastThemeId, byTheme };
    }

    const legacyTheme = window.localStorage.getItem(LEGACY_ACTIVE_THEME_KEY);
    if (isValidThemeId(legacyTheme)) {
      return { lastThemeId: legacyTheme, byTheme: {} };
    }
  } catch {
    // Ignore corrupted storage
  }

  return fallback;
}

export function saveUserStationSession(session: UserStationSession): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(USER_SESSION_STORAGE_KEY, JSON.stringify(session));
    window.localStorage.setItem(LEGACY_ACTIVE_THEME_KEY, session.lastThemeId);
  } catch {
    // Ignore storage quota errors
  }
}

export function getStoredThemeFilter(
  session: UserStationSession,
  themeId: ThemeId,
): ThemeSessionPreference {
  return session.byTheme[themeId] ?? { language: 'all', mood: 'all' };
}
