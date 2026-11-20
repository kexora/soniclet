import type { ThemeConfig, ThemeId } from '../types/radio';
import { bartanTimeConfig } from './bartan-time/config';
import { bhojpuriBangersConfig } from './bhojpuri-bangers/config';
import { busDriverConfig } from './bus-driver/config';
import { corporateMajdoorConfig } from './corporate-majdoor/config';
import { deluxeSalonConfig } from './deluxe-salon/config';
import { papaKeGaaneConfig } from './papa-ke-gaane/config';
import { rajuMistriConfig } from './raju-mistri/config';

export const THEMES: ThemeConfig[] = [
  deluxeSalonConfig,
  busDriverConfig,
  bhojpuriBangersConfig,
  bartanTimeConfig,
  rajuMistriConfig,
  papaKeGaaneConfig,
  corporateMajdoorConfig,
];

export const THEME_MAP: Record<ThemeId, ThemeConfig> = Object.fromEntries(
  THEMES.map((theme) => [theme.id, theme]),
) as Record<ThemeId, ThemeConfig>;

function normalizeRouteToken(raw: string): string {
  try {
    return decodeURIComponent(raw)
      .trim()
      .toLowerCase()
      .replace(/^\/+|\/+$/g, '')
      .replace(/[\s_]+/g, '-');
  } catch {
    return raw.trim().toLowerCase().replace(/^\/+|\/+$/g, '').replace(/[\s_]+/g, '-');
  }
}

const SLUG_ALIAS_TO_ID = new Map<string, ThemeId>();
for (const theme of THEMES) {
  SLUG_ALIAS_TO_ID.set(normalizeRouteToken(theme.id), theme.id);
  SLUG_ALIAS_TO_ID.set(normalizeRouteToken(theme.slug), theme.id);
  SLUG_ALIAS_TO_ID.set(normalizeRouteToken(theme.name), theme.id);
  for (const alias of theme.routeAliases ?? []) {
    SLUG_ALIAS_TO_ID.set(normalizeRouteToken(alias), theme.id);
  }
}

export function getThemeRoutePath(themeId: ThemeId): string {
  const theme = THEME_MAP[themeId] ?? THEME_MAP['bus-driver'];
  return `/${theme.slug}`;
}

/**
 * Resolves a ThemeId from the browser pathname (e.g. /deluxe-salon, /delux%20saloon)
 * or optional ?theme= query param. Returns null on root path '/'.
 */
export function parseThemeIdFromLocation(pathname: string, search = ''): ThemeId | null {
  const cleanSegment = pathname.replace(/^\/+|\/+$/g, '').split('/')[0] ?? '';
  if (cleanSegment) {
    const token = normalizeRouteToken(cleanSegment);
    const matched = SLUG_ALIAS_TO_ID.get(token);
    if (matched) return matched;
  }

  if (search) {
    const params = new URLSearchParams(search);
    const queryTheme = params.get('theme');
    if (queryTheme) {
      const matched = SLUG_ALIAS_TO_ID.get(normalizeRouteToken(queryTheme));
      if (matched) return matched;
    }
  }

  return null;
}
