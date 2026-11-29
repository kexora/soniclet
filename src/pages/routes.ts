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

function getBasePrefix(explicitBase?: string): string {
  const raw =
    explicitBase ??
    (typeof import.meta !== 'undefined'
      ? (import.meta as { env?: { BASE_URL?: string } }).env?.BASE_URL
      : undefined) ??
    '/';
  const trimmed = raw.trim().replace(/^\/+|\/+$/g, '');
  return trimmed ? `/${trimmed}` : '';
}

export type StaticPageId = 'about' | 'contact' | 'privacy-policy' | 'terms';

const STATIC_PAGE_ALIASES: Record<string, StaticPageId> = {
  about: 'about',
  'about-us': 'about',
  contact: 'contact',
  'contact-us': 'contact',
  privacy: 'privacy-policy',
  'privacy-policy': 'privacy-policy',
  terms: 'terms',
  'terms-of-service': 'terms',
  tos: 'terms',
};

export function getAdminRoutePath(basePath?: string): string {
  const prefix = getBasePrefix(basePath);
  return `${prefix}/admin`;
}

export function getStaticPageRoutePath(pageId: StaticPageId, basePath?: string): string {
  const prefix = getBasePrefix(basePath);
  return `${prefix}/${pageId}`;
}

export function parseStaticPageFromLocation(
  pathname: string,
  basePath?: string,
): StaticPageId | null {
  const prefix = getBasePrefix(basePath);
  let relativePath = pathname;
  if (prefix && (relativePath === prefix || relativePath.startsWith(`${prefix}/`))) {
    relativePath = relativePath.slice(prefix.length) || '/';
  }
  const firstSegment = relativePath.replace(/^\/+|\/+$/g, '').split('/')[0]?.toLowerCase() ?? '';
  return STATIC_PAGE_ALIASES[firstSegment] ?? null;
}

export function isAdminRoutePath(pathname: string, basePath?: string): boolean {
  const prefix = getBasePrefix(basePath);
  let relativePath = pathname;
  if (prefix && (relativePath === prefix || relativePath.startsWith(`${prefix}/`))) {
    relativePath = relativePath.slice(prefix.length) || '/';
  }
  const firstSegment = relativePath.replace(/^\/+|\/+$/g, '').split('/')[0]?.toLowerCase() ?? '';
  return firstSegment === 'admin';
}

export function getThemeRoutePath(
  themeId: ThemeId,
  basePath?: string,
  allThemes?: ThemeConfig[],
): string {
  const dynamicMatch = allThemes?.find((t) => t.id === themeId || t.slug === themeId);
  const theme = dynamicMatch ?? THEME_MAP[themeId];
  const slug = theme?.slug ?? themeId;
  const prefix = getBasePrefix(basePath);
  return `${prefix}/${slug}`;
}

/**
 * Resolves a ThemeId from the browser pathname (e.g. /deluxe-salon, /delux%20saloon,
 * /custom-theme, or /soniclet/deluxe-salon on GitHub Pages) or optional ?theme= query param.
 * Returns null on root path '/', '/admin', or standalone info pages.
 */
export function parseThemeIdFromLocation(
  pathname: string,
  search = '',
  basePath?: string,
  dynamicThemes?: ThemeConfig[],
): ThemeId | null {
  if (isAdminRoutePath(pathname, basePath)) return null;
  if (parseStaticPageFromLocation(pathname, basePath)) return null;

  const prefix = getBasePrefix(basePath);
  let relativePath = pathname;
  if (prefix && (relativePath === prefix || relativePath.startsWith(`${prefix}/`))) {
    relativePath = relativePath.slice(prefix.length) || '/';
  }

  const lookupMap = new Map<string, ThemeId>(SLUG_ALIAS_TO_ID);
  for (const theme of dynamicThemes ?? []) {
    lookupMap.set(normalizeRouteToken(theme.id), theme.id);
    lookupMap.set(normalizeRouteToken(theme.slug), theme.id);
    lookupMap.set(normalizeRouteToken(theme.name), theme.id);
  }

  const segments = relativePath.replace(/^\/+|\/+$/g, '').split('/').filter(Boolean);
  for (let i = 0; i < segments.length; i += 1) {
    const token = normalizeRouteToken(segments[i]);
    const matched = lookupMap.get(token);
    if (matched) return matched;
  }

  if (search) {
    const params = new URLSearchParams(search);
    const queryTheme = params.get('theme');
    if (queryTheme) {
      const matched = lookupMap.get(normalizeRouteToken(queryTheme));
      if (matched) return matched;
    }
  }

  return null;
}
