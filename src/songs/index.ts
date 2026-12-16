import type {
  CatalogSongEntry,
  CatalogThemeEntry,
  CompactCatalogSong,
} from '../types/catalog';
import type { MoodTag, ThemeConfig } from '../types/radio';
import {
  compactSongToEntry,
  mergePublicCatalog,
  VALID_MOODS,
} from '../utils/catalogEngine';

const VALID_MOOD_SET = new Set<string>(VALID_MOODS);

function normalizeMoods(rawMoods: readonly string[] | undefined, fallback: MoodTag = 'relaxed'): MoodTag[] {
  const list = Array.isArray(rawMoods) ? rawMoods : [];
  const valid = Array.from(
    new Set(list.filter((m): m is MoodTag => VALID_MOOD_SET.has(m))),
  );
  return valid.length > 0 ? valid : [fallback];
}

export function normalizeCatalogThemes(rawThemes: unknown): CatalogThemeEntry[] {
  if (!Array.isArray(rawThemes)) return [];
  return rawThemes
    .filter((item): item is Partial<CatalogThemeEntry> => Boolean(item && typeof item === 'object'))
    .filter((item) => Boolean(item.id || item.slug))
    .map((theme, idx) => ({
      id: String(theme.id || theme.slug),
      slug: String(theme.slug || theme.id),
      name: String(theme.name || theme.id || 'Station'),
      hindiTitle: String(theme.hindiTitle || theme.name || theme.id || 'स्टेशन'),
      topKicker: String(theme.topKicker ?? ''),
      subKicker: String(theme.subKicker ?? ''),
      description: String(theme.description ?? ''),
      sfxKind: theme.sfxKind ?? 'horn',
      sfxEnglishLabel: String(theme.sfxEnglishLabel || 'Station SFX'),
      sfxHindiLabel: String(theme.sfxHindiLabel || 'साउंड इफेक्ट'),
      moods: normalizeMoods(theme.moods, 'happy'),
      bestTimePeriod: theme.bestTimePeriod ?? 'evening',
      accentColor: String(theme.accentColor || '#F59E0B'),
      bgColor: String(theme.bgColor || '#120E0B'),
      heroShadow: String(theme.heroShadow || theme.accentColor || '#B45309'),
      isBuiltIn: Boolean(theme.isBuiltIn),
      isBlocked: Boolean(theme.isBlocked),
      sortOrder: typeof theme.sortOrder === 'number' ? theme.sortOrder : idx,
      iconId: theme.iconId ?? '',
      artworkMode: theme.artworkMode ?? 'default',
      artworkPresetId: theme.artworkPresetId ?? '',
      artworkUrl: theme.artworkUrl ?? '',
    }));
}

export function normalizeCompactSongsForTheme(
  themeId: string,
  rawSongs: unknown,
): CatalogSongEntry[] {
  if (!Array.isArray(rawSongs)) return [];
  return rawSongs
    .filter((item): item is CompactCatalogSong => Boolean(item && typeof item === 'object' && 'videoId' in item))
    .map((song, idx) => compactSongToEntry(themeId, song, idx));
}

function resolveCatalogBase(baseUrl?: string): string {
  const raw =
    baseUrl ??
    (typeof import.meta !== 'undefined'
      ? (import.meta as { env?: { BASE_URL?: string } }).env?.BASE_URL
      : undefined) ??
    '/';
  return raw.replace(/\/+$/, '/');
}

export async function fetchPublicThemesCatalog(baseUrl?: string): Promise<CatalogThemeEntry[]> {
  const base = resolveCatalogBase(baseUrl);
  const res = await fetch(`${base}catalog/themes.json`, {
    cache: 'no-cache',
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) {
    throw new Error(`Failed to load catalog themes (${res.status})`);
  }
  const data = (await res.json()) as unknown;
  return normalizeCatalogThemes(data);
}

export async function fetchCategorySongsCatalog(
  themeIdOrSlug: string,
  baseUrl?: string,
): Promise<CatalogSongEntry[]> {
  const base = resolveCatalogBase(baseUrl);
  const safeSlug = encodeURIComponent(themeIdOrSlug.trim().toLowerCase());
  try {
    const res = await fetch(`${base}catalog/songs/${safeSlug}.json`, {
      cache: 'no-cache',
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return [];
    const contentType = res.headers.get('content-type') ?? '';
    if (!contentType.includes('json')) return [];
    const data = (await res.json()) as unknown;
    return normalizeCompactSongsForTheme(themeIdOrSlug, data);
  } catch {
    return [];
  }
}

/**
 * Fetches `/catalog/themes.json` and every category's compact `/catalog/songs/<slug>.json`
 * file dynamically so categories added via `/admin` appear automatically on the website
 * with zero code edits.
 */
export async function fetchAllPublicCatalog(
  builtInThemes: ThemeConfig[],
  baseUrl?: string,
): Promise<{
  themes: ThemeConfig[];
  rawThemes: CatalogThemeEntry[];
  rawSongs: CatalogSongEntry[];
}> {
  const rawThemes = await fetchPublicThemesCatalog(baseUrl);
  const songLists = await Promise.all(
    rawThemes.map((t) => fetchCategorySongsCatalog(t.slug || t.id, baseUrl)),
  );
  const rawSongs = songLists.flat();
  const merged = mergePublicCatalog(builtInThemes, rawThemes, rawSongs);
  return {
    themes: merged.themes,
    rawThemes,
    rawSongs,
  };
}
