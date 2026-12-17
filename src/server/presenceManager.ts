import type { ThemeId } from '../types/radio.ts';

export const PRESENCE_THEME_IDS: ThemeId[] = [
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
      'salon-and-chill': 0,
      'bus-and-safar': 0,
      'truck-and-highway': 0,
      'shaadi-and-baraat': 0,
      'party-and-dance': 0,
      'heartbreak-and-dard': 0,
      'pyaar-and-romance': 0,
      '90s-and-purane-hits': 0,
      'gym-and-josh': 0,
      'desi-and-bhojpuri-tadka': 0,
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
