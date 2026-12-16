import type {
  CatalogSongEntry,
  CatalogThemeEntry,
  CompactCatalogSong,
  SongFormInput,
  ThemeFormInput,
} from '../../src/types/catalog';
import {
  buildDefaultSeedThemes,
  compactSongToEntry,
  entryToCompactSong,
  sanitizeSongPayload,
  sanitizeThemePayload,
  slugifyThemeId,
} from '../../src/utils/catalogEngine';
import { THEMES as BUILTIN_THEMES } from '../../src/pages/routes';

export interface CatalogStorageAdapter {
  readThemes: () => Promise<CatalogThemeEntry[]>;
  writeThemes: (themes: CatalogThemeEntry[], commitMessage: string) => Promise<void>;
  readCategorySongs: (slug: string) => Promise<CompactCatalogSong[] | null>;
  writeCategorySongs: (
    slug: string,
    songs: CompactCatalogSong[],
    commitMessage: string,
  ) => Promise<void>;
  deleteCategorySongs: (slug: string, commitMessage: string) => Promise<void>;
}

export type CatalogMutationAction =
  | { action: 'sync-defaults' }
  | { action: 'save-theme'; theme: ThemeFormInput; isEdit?: boolean }
  | { action: 'toggle-theme-block'; themeId: string; isBlocked: boolean }
  | { action: 'delete-theme'; themeId: string }
  | { action: 'save-song'; song: SongFormInput; isEdit?: boolean; previousThemeId?: string }
  | { action: 'toggle-song-block'; themeId: string; videoId: string; isBlocked: boolean }
  | { action: 'delete-song'; themeId: string; videoId: string }
  | {
      action: 'bulk-import-songs';
      themeId: string;
      songs: SongFormInput[];
      skipDuplicates?: boolean;
    }
  | {
      action: 'bulk-delete-songs';
      targets: Array<{ themeId: string; videoId: string }>;
    };

export interface CatalogMutationResult {
  ok: true;
  message: string;
  addedCount?: number;
  skippedCount?: number;
  themesAdded?: number;
  deletedCount?: number;
  themes: CatalogThemeEntry[];
  songs: CatalogSongEntry[];
}

export async function loadFullCatalogFromAdapter(
  storage: CatalogStorageAdapter,
): Promise<{ themes: CatalogThemeEntry[]; songs: CatalogSongEntry[] }> {
  const themes = await storage.readThemes();
  const sortedThemes = [...themes].sort((a, b) => a.sortOrder - b.sortOrder);

  const songGroups = await Promise.all(
    sortedThemes.map(async (theme) => {
      const slug = slugifyThemeId(theme.slug || theme.id);
      const compactList = (await storage.readCategorySongs(slug)) ?? [];
      return compactList.map((raw, idx) => compactSongToEntry(theme.id, raw, idx));
    }),
  );

  return {
    themes: sortedThemes,
    songs: songGroups.flat(),
  };
}

export async function applyCatalogMutation(
  storage: CatalogStorageAdapter,
  payload: CatalogMutationAction,
): Promise<CatalogMutationResult> {
  const themes = await storage.readThemes();

  switch (payload.action) {
    case 'sync-defaults': {
      const existingIds = new Set(themes.map((t) => t.id));
      const seeds = buildDefaultSeedThemes(BUILTIN_THEMES);
      const missing = seeds.filter((s) => !existingIds.has(s.id));
      if (missing.length === 0) {
        const snapshot = await loadFullCatalogFromAdapter(storage);
        return {
          ok: true,
          themesAdded: 0,
          message: 'All default themes are already present in public/catalog/themes.json.',
          ...snapshot,
        };
      }
      const nextThemes = [...themes, ...missing].sort((a, b) => a.sortOrder - b.sortOrder);
      await storage.writeThemes(
        nextThemes,
        `chore(catalog): sync ${missing.length} default radio categories`,
      );
      for (const created of missing) {
        const existingSongs = await storage.readCategorySongs(created.slug);
        if (existingSongs === null) {
          await storage.writeCategorySongs(
            created.slug,
            [],
            `chore(catalog): initialize ${created.slug}.json`,
          );
        }
      }
      const snapshot = await loadFullCatalogFromAdapter(storage);
      return {
        ok: true,
        themesAdded: missing.length,
        message: `Synced ${missing.length} default station themes to catalog.`,
        ...snapshot,
      };
    }

    case 'save-theme': {
      const sanitized = sanitizeThemePayload(payload.theme);
      const idx = themes.findIndex((t) => t.id === sanitized.id);
      const isEdit = Boolean(payload.isEdit) && idx !== -1;

      if (!payload.isEdit && idx !== -1) {
        throw new Error(`Theme "${sanitized.id}" already exists. Edit it instead.`);
      }

      const nextThemes = [...themes];
      if (isEdit) {
        const prev = nextThemes[idx];
        nextThemes[idx] = { ...sanitized, isBuiltIn: prev.isBuiltIn };
      } else {
        nextThemes.push(sanitized);
      }
      nextThemes.sort((a, b) => a.sortOrder - b.sortOrder);

      await storage.writeThemes(
        nextThemes,
        `${isEdit ? 'feat' : 'add'}(catalog): ${isEdit ? 'update' : 'create'} category "${sanitized.name}"`,
      );

      if (!isEdit) {
        const existingFile = await storage.readCategorySongs(sanitized.slug);
        if (existingFile === null) {
          await storage.writeCategorySongs(
            sanitized.slug,
            [],
            `add(catalog): initialize songs/${sanitized.slug}.json`,
          );
        }
      }

      const snapshot = await loadFullCatalogFromAdapter(storage);
      return {
        ok: true,
        message: isEdit
          ? `Updated theme "${sanitized.name}".`
          : `Created theme "${sanitized.name}" and public/catalog/songs/${sanitized.slug}.json.`,
        ...snapshot,
      };
    }

    case 'toggle-theme-block': {
      const idx = themes.findIndex((t) => t.id === payload.themeId);
      if (idx === -1) {
        throw new Error(`Theme "${payload.themeId}" was not found.`);
      }
      const nextThemes = [...themes];
      nextThemes[idx] = { ...nextThemes[idx], isBlocked: Boolean(payload.isBlocked) };
      await storage.writeThemes(
        nextThemes,
        `chore(catalog): ${payload.isBlocked ? 'block' : 'unblock'} category "${nextThemes[idx].name}"`,
      );
      const snapshot = await loadFullCatalogFromAdapter(storage);
      return {
        ok: true,
        message: payload.isBlocked
          ? `Blocked "${nextThemes[idx].name}" — hidden from public listeners.`
          : `Unblocked "${nextThemes[idx].name}" — now live on radio.`,
        ...snapshot,
      };
    }

    case 'delete-theme': {
      const target = themes.find((t) => t.id === payload.themeId);
      if (!target) {
        throw new Error(`Theme "${payload.themeId}" was not found.`);
      }
      const nextThemes = themes.filter((t) => t.id !== payload.themeId);
      await storage.writeThemes(
        nextThemes,
        `chore(catalog): delete category "${target.name}"`,
      );
      await storage.deleteCategorySongs(
        target.slug || target.id,
        `chore(catalog): remove songs/${target.slug || target.id}.json`,
      );
      const snapshot = await loadFullCatalogFromAdapter(storage);
      return {
        ok: true,
        message: `Deleted theme "${target.name}" and its song file.`,
        ...snapshot,
      };
    }

    case 'save-song': {
      const sanitized = sanitizeSongPayload(payload.song);
      const targetTheme = themes.find((t) => t.id === sanitized.themeId);
      if (!targetTheme) {
        throw new Error(`Category "${sanitized.themeId}" does not exist.`);
      }
      const targetSlug = targetTheme.slug || targetTheme.id;
      const existingCompact = (await storage.readCategorySongs(targetSlug)) ?? [];
      const compactItem = entryToCompactSong(sanitized);

      const prevThemeId = payload.previousThemeId?.trim();
      if (payload.isEdit && prevThemeId && prevThemeId !== sanitized.themeId) {
        const oldTheme = themes.find((t) => t.id === prevThemeId);
        if (oldTheme) {
          const oldSlug = oldTheme.slug || oldTheme.id;
          const oldSongs = (await storage.readCategorySongs(oldSlug)) ?? [];
          const filteredOld = oldSongs.filter((s) => s.videoId !== sanitized.videoId);
          await storage.writeCategorySongs(
            oldSlug,
            filteredOld,
            `chore(catalog): move "${sanitized.title}" out of ${oldSlug}`,
          );
        }
      }

      const nextList = [...existingCompact];
      const existingIdx = nextList.findIndex((s) => s.videoId === sanitized.videoId);
      if (existingIdx !== -1) {
        nextList[existingIdx] = compactItem;
      } else {
        nextList.push(compactItem);
      }

      await storage.writeCategorySongs(
        targetSlug,
        nextList,
        `${payload.isEdit ? 'fix' : 'add'}(catalog): ${payload.isEdit ? 'update' : 'add'} "${sanitized.title}" in ${targetSlug}`,
      );

      const snapshot = await loadFullCatalogFromAdapter(storage);
      return {
        ok: true,
        message: payload.isEdit
          ? `Updated song "${sanitized.title}".`
          : `Added "${sanitized.title}" to ${targetTheme.name}.`,
        ...snapshot,
      };
    }

    case 'toggle-song-block': {
      const theme = themes.find((t) => t.id === payload.themeId);
      const slug = theme?.slug || slugifyThemeId(payload.themeId);
      const songs = (await storage.readCategorySongs(slug)) ?? [];
      const idx = songs.findIndex((s) => s.videoId === payload.videoId);
      if (idx === -1) {
        throw new Error(`Song "${payload.videoId}" not found in "${slug}".`);
      }
      const nextSongs = [...songs];
      const updated = { ...nextSongs[idx] };
      if (payload.isBlocked) {
        updated.isBlocked = true;
      } else {
        delete updated.isBlocked;
      }
      nextSongs[idx] = updated;
      await storage.writeCategorySongs(
        slug,
        nextSongs,
        `chore(catalog): ${payload.isBlocked ? 'block' : 'unblock'} "${updated.title}" in ${slug}`,
      );
      const snapshot = await loadFullCatalogFromAdapter(storage);
      return {
        ok: true,
        message: payload.isBlocked
          ? `Blocked "${updated.title}" from public playback.`
          : `Unblocked "${updated.title}".`,
        ...snapshot,
      };
    }

    case 'delete-song': {
      const theme = themes.find((t) => t.id === payload.themeId);
      const slug = theme?.slug || slugifyThemeId(payload.themeId);
      const songs = (await storage.readCategorySongs(slug)) ?? [];
      const target = songs.find((s) => s.videoId === payload.videoId);
      const nextSongs = songs.filter((s) => s.videoId !== payload.videoId);
      await storage.writeCategorySongs(
        slug,
        nextSongs,
        `chore(catalog): remove "${target?.title ?? payload.videoId}" from ${slug}`,
      );
      const snapshot = await loadFullCatalogFromAdapter(storage);
      return {
        ok: true,
        message: 'Song deleted from category catalog.',
        ...snapshot,
      };
    }

    case 'bulk-import-songs': {
      const theme = themes.find((t) => t.id === payload.themeId);
      if (!theme) {
        throw new Error(`Category "${payload.themeId}" does not exist.`);
      }
      const slug = theme.slug || theme.id;
      const existingSongs = (await storage.readCategorySongs(slug)) ?? [];
      const existingByVid = new Map<string, number>();
      existingSongs.forEach((s, idx) => existingByVid.set(s.videoId, idx));

      const skipDuplicates = payload.skipDuplicates ?? true;
      const nextSongs = [...existingSongs];
      let addedCount = 0;
      let skippedCount = 0;

      for (const rawInput of payload.songs) {
        const sanitized = sanitizeSongPayload({ ...rawInput, themeId: theme.id });
        const compact = entryToCompactSong(sanitized);
        const dupIdx = existingByVid.get(compact.videoId);
        if (dupIdx !== undefined) {
          if (skipDuplicates) {
            skippedCount += 1;
            continue;
          }
          nextSongs[dupIdx] = compact;
          addedCount += 1;
        } else {
          existingByVid.set(compact.videoId, nextSongs.length);
          nextSongs.push(compact);
          addedCount += 1;
        }
      }

      if (addedCount > 0) {
        await storage.writeCategorySongs(
          slug,
          nextSongs,
          `add(catalog): import ${addedCount} tracks into ${slug}`,
        );
      }

      const snapshot = await loadFullCatalogFromAdapter(storage);
      return {
        ok: true,
        addedCount,
        skippedCount,
        message:
          addedCount === 0 && skippedCount > 0
            ? `All ${skippedCount} songs were already in "${theme.name}".`
            : `Imported ${addedCount} ${addedCount === 1 ? 'song' : 'songs'} into "${theme.name}"${skippedCount > 0 ? ` (${skippedCount} duplicates skipped)` : ''}.`,
        ...snapshot,
      };
    }

    case 'bulk-delete-songs': {
      const byTheme = new Map<string, Set<string>>();
      for (const target of payload.targets) {
        const set = byTheme.get(target.themeId) ?? new Set<string>();
        set.add(target.videoId);
        byTheme.set(target.themeId, set);
      }

      let deletedCount = 0;
      for (const [themeId, videoIds] of byTheme.entries()) {
        const theme = themes.find((t) => t.id === themeId);
        const slug = theme?.slug || slugifyThemeId(themeId);
        const songs = (await storage.readCategorySongs(slug)) ?? [];
        const remaining = songs.filter((s) => !videoIds.has(s.videoId));
        const removed = songs.length - remaining.length;
        if (removed > 0) {
          deletedCount += removed;
          await storage.writeCategorySongs(
            slug,
            remaining,
            `chore(catalog): clear ${removed} songs from ${slug}`,
          );
        }
      }

      const snapshot = await loadFullCatalogFromAdapter(storage);
      return {
        ok: true,
        deletedCount,
        message: `Cleared ${deletedCount} ${deletedCount === 1 ? 'song' : 'songs'} from catalog.`,
        ...snapshot,
      };
    }
  }
}
