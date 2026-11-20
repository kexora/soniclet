import type { MoodTag, ThemeId, ThemeSessionPreference, UserStationSession } from '../types/radio';

export const USER_SESSION_STORAGE_KEY = 'soniclet-user-session-v1';
export const LEGACY_ACTIVE_THEME_KEY = 'desi-radio-active-theme-v1';

const VALID_THEME_IDS: ThemeId[] = [
  'deluxe-salon',
  'bus-driver',
  'bhojpuri-bangers',
  'bartan-time',
  'raju-mistri',
  'papa-ke-gaane',
  'corporate-majdoor',
];

const VALID_MOODS = new Set<MoodTag>([
  'night-drive',
  'nostalgia',
  'chill',
  'high-energy',
  'morning',
  'focus',
  'desi-hustle',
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
    lastThemeId: 'bus-driver',
    byTheme: {},
  };

  if (typeof window === 'undefined') return fallback;

  try {
    const raw = window.localStorage.getItem(USER_SESSION_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<UserStationSession>;
      const lastThemeId = isValidThemeId(parsed.lastThemeId) ? parsed.lastThemeId : 'bus-driver';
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
