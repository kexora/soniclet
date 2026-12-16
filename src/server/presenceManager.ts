import type { ThemeId } from '../types/radio.ts';

export const PRESENCE_THEME_IDS: ThemeId[] = [
  'deluxe-salon',
  'bus-driver',
  'bhojpuri-bangers',
  'bartan-time',
  'raju-mistri',
  'papa-ke-gaane',
  'corporate-majdoor',
];

export function isPresenceThemeId(
  value: string | null | undefined,
  dynamicIds?: ReadonlySet<string> | readonly string[],
): value is ThemeId {
  if (!value) return false;
  if (PRESENCE_THEME_IDS.includes(value as ThemeId)) return true;
  if (!dynamicIds) return false;
  return Array.isArray(dynamicIds)
    ? dynamicIds.includes(value)
    : (dynamicIds as ReadonlySet<string>).has(value);
}

export interface PresenceSnapshot {
  counts: Record<ThemeId, number>;
  total: number;
}

/**
 * Server-authoritative room presence tracker mapping each connected WebSocket
 * clientId to the radio theme room they are currently listening to.
 */
export class PresenceManager {
  private readonly clientToTheme = new Map<string, ThemeId>();

  join(clientId: string, themeId: ThemeId): boolean {
    const prev = this.clientToTheme.get(clientId);
    if (prev === themeId) {
      return false;
    }
    this.clientToTheme.set(clientId, themeId);
    return true;
  }

  leave(clientId: string): boolean {
    return this.clientToTheme.delete(clientId);
  }

  getSnapshot(): PresenceSnapshot {
    const counts: Record<ThemeId, number> = {
      'deluxe-salon': 0,
      'bus-driver': 0,
      'bhojpuri-bangers': 0,
      'bartan-time': 0,
      'raju-mistri': 0,
      'papa-ke-gaane': 0,
      'corporate-majdoor': 0,
    };

    for (const themeId of this.clientToTheme.values()) {
      counts[themeId] = (counts[themeId] ?? 0) + 1;
    }

    return {
      counts,
      total: this.clientToTheme.size,
    };
  }
}
