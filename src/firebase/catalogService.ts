import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { THEMES as BUILTIN_THEMES } from '../pages/routes';
import type {
  FirestoreAdminUser,
  FirestorePresenceDoc,
  FirestorePublicCatalogSnapshot,
  FirestoreSongDoc,
  FirestoreThemeDoc,
  SongFormInput,
  ThemeFormInput,
} from '../types/firebase';
import {
  buildDefaultSeedThemes,
  clampString,
  DOC_ID_REGEX,
  sanitizeSongPayload,
  sanitizeThemePayload,
} from '../utils/firebaseCatalog';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  handleFirestoreError,
  OperationType,
} from './config';

export function formatFirestoreActionError(err: unknown, fallback: string): string {
  if (!(err instanceof Error)) return fallback;
  const raw = err.message.trim();
  if (!raw) return fallback;
  if (raw.startsWith('{') && raw.endsWith('}')) {
    try {
      const parsed = JSON.parse(raw) as {
        error?: string;
        operationType?: string;
        path?: string | null;
      };
      if (parsed.error) {
        const cleanErr = parsed.error.replace(/^FirebaseError:\s*/i, '');
        if (/Missing or insufficient permissions/i.test(cleanErr)) {
          return `Permission denied on ${parsed.path || 'Firestore'}. Ensure your admin account is verified and signed in.`;
        }
        return cleanErr;
      }
    } catch {
      // Fallback to raw message
    }
  }
  return raw;
}

function isFirestoreTimestampLike(val: unknown): boolean {
  return Boolean(
    val &&
      typeof val === 'object' &&
      ('toMillis' in (val as Record<string, unknown>) ||
        ('seconds' in (val as Record<string, unknown>) &&
          'nanoseconds' in (val as Record<string, unknown>))),
  );
}

export async function verifyAdminAccess(user: User | null): Promise<{
  isAdmin: boolean;
  role: 'superadmin' | 'admin' | null;
}> {
  if (!user || !user.emailVerified || !user.email) {
    return { isAdmin: false, role: null };
  }

  if (user.email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()) {
    // Ensure bootstrapped owner has an active record in /admins/{uid}
    try {
      const ref = doc(db, 'admins', user.uid);
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        await setDoc(ref, {
          uid: user.uid,
          email: user.email,
          displayName: clampString(user.displayName || 'Soniclet Owner', 120),
          role: 'superadmin',
          isActive: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch {
      // Owner still passes rules via bootstrapped email check even if write fails
    }
    return { isAdmin: true, role: 'superadmin' };
  }

  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    if (snap.exists()) {
      const data = snap.data() as FirestoreAdminUser;
      if (data.isActive) {
        return { isAdmin: true, role: data.role };
      }
    }
    return { isAdmin: false, role: null };
  } catch {
    return { isAdmin: false, role: null };
  }
}

const PUBLIC_CATALOG_CACHE_KEY = 'soniclet-public-catalog-cache-v2';
const PUBLIC_CATALOG_TTL_MS = 30 * 60 * 1000; // 30 minutes local cache -> 0 Firestore reads on revisit/refresh

export interface CachedPublicCatalog {
  themes: FirestoreThemeDoc[];
  songs: FirestoreSongDoc[];
  fetchedAt: number;
  source: 'cache' | 'snapshot' | 'collections';
}

export function readLocalCatalogCache(allowStale = false): CachedPublicCatalog | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(PUBLIC_CATALOG_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as {
      themes?: FirestoreThemeDoc[];
      songs?: FirestoreSongDoc[];
      fetchedAt?: number;
    };
    if (!Array.isArray(parsed.themes) || !Array.isArray(parsed.songs) || !parsed.fetchedAt) {
      return null;
    }
    const age = Date.now() - parsed.fetchedAt;
    if (!allowStale && age > PUBLIC_CATALOG_TTL_MS) {
      return null;
    }
    return {
      themes: parsed.themes,
      songs: parsed.songs,
      fetchedAt: parsed.fetchedAt,
      source: 'cache',
    };
  } catch {
    return null;
  }
}

export function clearLocalCatalogCache(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(PUBLIC_CATALOG_CACHE_KEY);
  } catch {
    // ignore storage errors
  }
}

function writeLocalCatalogCache(themes: FirestoreThemeDoc[], songs: FirestoreSongDoc[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      PUBLIC_CATALOG_CACHE_KEY,
      JSON.stringify({
        themes,
        songs,
        fetchedAt: Date.now(),
      }),
    );
  } catch {
    // ignore quota errors
  }
}

/**
 * High-scale, ultra-low-read public catalog loader designed for 100,000+ concurrent listeners:
 * 1. Serves fresh 30-min browser cache in 0 Firestore reads.
 * 2. On cache miss, fetches the single pre-compiled `publicCatalog/snapshot` document (1 read total!).
 * 3. Falls back cleanly to one-shot `getDocs` on `themes` + `songs` if snapshot hasn't been published yet.
 * Never attaches continuous `onSnapshot` fan-out listeners on public radio pages.
 */
export async function fetchPublicCatalogCached(options?: {
  forceRefresh?: boolean;
}): Promise<CachedPublicCatalog> {
  if (!options?.forceRefresh) {
    const cached = readLocalCatalogCache(false);
    if (cached) {
      return cached;
    }
  }

  // Try single-document snapshot first (1 Firestore read for the entire station catalog)
  try {
    const snapRef = doc(db, 'publicCatalog', 'snapshot');
    const snap = await getDoc(snapRef);
    if (snap.exists()) {
      const data = snap.data() as FirestorePublicCatalogSnapshot;
      if (Array.isArray(data.themes) && Array.isArray(data.songs) && data.themes.length > 0) {
        const themes = [...data.themes]
          .filter((t) => !t.isBlocked)
          .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)) as FirestoreThemeDoc[];
        const songs = [...data.songs]
          .filter((s) => !s.isBlocked)
          .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)) as FirestoreSongDoc[];
        writeLocalCatalogCache(themes, songs);
        return { themes, songs, fetchedAt: Date.now(), source: 'snapshot' };
      }
    }
  } catch {
    // Fall back to one-shot collection queries if snapshot does not exist yet
  }

  try {
    const [themesSnap, songsSnap] = await Promise.all([
      getDocs(query(collection(db, 'themes'), where('isBlocked', '==', false))),
      getDocs(query(collection(db, 'songs'), where('isBlocked', '==', false))),
    ]);

    const themes = themesSnap.docs
      .map((d) => d.data() as FirestoreThemeDoc)
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
    const songs = songsSnap.docs
      .map((d) => d.data() as FirestoreSongDoc)
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));

    writeLocalCatalogCache(themes, songs);
    return { themes, songs, fetchedAt: Date.now(), source: 'collections' };
  } catch (error) {
    // Serve stale local cache if network/quota is temporarily unavailable so radio never lags or fails
    const stale = readLocalCatalogCache(true);
    if (stale) return stale;
    try {
      handleFirestoreError(error, OperationType.LIST, 'themes');
    } catch {
      // Logged
    }
    return { themes: [], songs: [], fetchedAt: Date.now(), source: 'collections' };
  }
}

/**
 * Compiles all unblocked themes & songs into a single `publicCatalog/snapshot` document.
 * Called automatically after every Admin mutation so 100k+ listeners load everything in 1 read.
 */
export async function publishPublicCatalogSnapshot(adminUid: string): Promise<{
  themeCount: number;
  songCount: number;
}> {
  const [themesSnap, songsSnap] = await Promise.all([
    getDocs(query(collection(db, 'themes'), where('isBlocked', '==', false))),
    getDocs(query(collection(db, 'songs'), where('isBlocked', '==', false))),
  ]);

  const compactThemes = themesSnap.docs
    .map((d) => {
      const t = d.data() as FirestoreThemeDoc;
      return {
        id: t.id,
        slug: t.slug,
        name: t.name,
        hindiTitle: t.hindiTitle,
        topKicker: t.topKicker,
        subKicker: t.subKicker,
        description: t.description,
        sfxKind: t.sfxKind,
        sfxEnglishLabel: t.sfxEnglishLabel,
        sfxHindiLabel: t.sfxHindiLabel,
        moods: t.moods,
        bestTimePeriod: t.bestTimePeriod,
        accentColor: t.accentColor,
        bgColor: t.bgColor,
        heroShadow: t.heroShadow,
        isBuiltIn: t.isBuiltIn,
        isBlocked: false,
        sortOrder: t.sortOrder,
        iconId: t.iconId ?? '',
        artworkMode: t.artworkMode ?? 'default',
        artworkPresetId: t.artworkPresetId ?? '',
        artworkUrl: t.artworkUrl ?? '',
        createdBy: t.createdBy,
      };
    })
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
    .slice(0, 200);

  const activeThemeIdSet = new Set(compactThemes.map((t) => t.id));
  const compactSongs = songsSnap.docs
    .map((d) => {
      const s = d.data() as FirestoreSongDoc;
      return {
        id: s.id,
        themeId: s.themeId,
        videoId: s.videoId,
        title: s.title,
        artist: s.artist,
        language: s.language,
        moods: s.moods,
        durationSec: s.durationSec,
        durationLabel: s.durationLabel,
        thumbnail: s.thumbnail,
        isBlocked: false,
        sortOrder: s.sortOrder,
        createdBy: s.createdBy,
      };
    })
    .filter((s) => activeThemeIdSet.has(s.themeId))
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
    .slice(0, 2500);

  await setDoc(doc(db, 'publicCatalog', 'snapshot'), {
    version: Date.now(),
    themes: compactThemes,
    songs: compactSongs,
    updatedBy: clampString(adminUid, 128),
    updatedAt: serverTimestamp(),
  });

  clearLocalCatalogCache();
  return { themeCount: compactThemes.length, songCount: compactSongs.length };
}

export function subscribePublicThemes(
  onData: (themes: FirestoreThemeDoc[]) => void,
  onError?: (err: unknown) => void,
): Unsubscribe {
  const path = 'themes';
  const q = query(collection(db, path), where('isBlocked', '==', false));
  return onSnapshot(
    q,
    (snapshot) => {
      const rows = snapshot.docs.map((d) => d.data() as FirestoreThemeDoc);
      rows.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
      onData(rows);
    },
    (error) => {
      if (onError) onError(error);
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch {
        // Logged by handleFirestoreError
      }
    },
  );
}

export function subscribePublicSongs(
  onData: (songs: FirestoreSongDoc[]) => void,
  onError?: (err: unknown) => void,
): Unsubscribe {
  const path = 'songs';
  const q = query(collection(db, path), where('isBlocked', '==', false));
  return onSnapshot(
    q,
    (snapshot) => {
      const rows = snapshot.docs.map((d) => d.data() as FirestoreSongDoc);
      rows.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
      onData(rows);
    },
    (error) => {
      if (onError) onError(error);
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch {
        // Logged by handleFirestoreError
      }
    },
  );
}

export function subscribeAdminThemes(
  onData: (themes: FirestoreThemeDoc[]) => void,
  onError?: (err: unknown) => void,
): Unsubscribe {
  const path = 'themes';
  return onSnapshot(
    collection(db, path),
    (snapshot) => {
      const rows = snapshot.docs.map((d) => d.data() as FirestoreThemeDoc);
      rows.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
      onData(rows);
    },
    (error) => {
      if (onError) onError(error);
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch {
        // Logged
      }
    },
  );
}

export function subscribeAdminSongs(
  onData: (songs: FirestoreSongDoc[]) => void,
  onError?: (err: unknown) => void,
): Unsubscribe {
  const path = 'songs';
  return onSnapshot(
    collection(db, path),
    (snapshot) => {
      const rows = snapshot.docs.map((d) => d.data() as FirestoreSongDoc);
      rows.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
      onData(rows);
    },
    (error) => {
      if (onError) onError(error);
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch {
        // Logged
      }
    },
  );
}

export function subscribeAdminUsers(
  onData: (admins: FirestoreAdminUser[]) => void,
  onError?: (err: unknown) => void,
): Unsubscribe {
  const path = 'admins';
  return onSnapshot(
    collection(db, path),
    (snapshot) => {
      const rows = snapshot.docs.map((d) => d.data() as FirestoreAdminUser);
      onData(rows);
    },
    (error) => {
      if (onError) onError(error);
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch {
        // Logged
      }
    },
  );
}

export function subscribeLivePresence(
  onData: (sessions: FirestorePresenceDoc[]) => void,
  onError?: (err: unknown) => void,
): Unsubscribe {
  const path = 'livePresence';
  const q = query(collection(db, path), where('isActive', '==', true));
  return onSnapshot(
    q,
    (snapshot) => {
      const rows = snapshot.docs.map((d) => d.data() as FirestorePresenceDoc);
      onData(rows);
    },
    (error) => {
      if (onError) onError(error);
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch {
        // Logged
      }
    },
  );
}

/**
 * Ultra-low-read aggregation query using Firestore `getCountFromServer`:
 * counts up to 1,000 active sessions per 1 read (vs 1,000 reads with onSnapshot).
 * Uses equality filters only so zero composite indexes are required.
 */
export async function fetchThemeLiveCount(themeId: string): Promise<number> {
  try {
    const q = query(
      collection(db, 'livePresence'),
      where('isActive', '==', true),
      where('themeId', '==', themeId),
    );
    const agg = await getCountFromServer(q);
    return agg.data().count;
  } catch {
    return 0;
  }
}

export async function fetchAllThemesLiveCounts(themeIds: string[]): Promise<{
  countsByTheme: Record<string, number>;
  totalListeners: number;
}> {
  const countsByTheme: Record<string, number> = {};
  let totalListeners = 0;

  try {
    const results = await Promise.all(
      themeIds.map(async (id) => ({ id, count: await fetchThemeLiveCount(id) })),
    );
    for (const item of results) {
      countsByTheme[item.id] = item.count;
      totalListeners += item.count;
    }
  } catch {
    // Non-blocking fallback
  }

  return { countsByTheme, totalListeners };
}

export async function upsertPresenceHeartbeat(
  sessionId: string,
  themeId: string,
  isPlaying: boolean,
): Promise<{ quotaExhausted?: boolean }> {
  const path = `livePresence/${sessionId}`;
  try {
    await setDoc(
      doc(db, 'livePresence', sessionId),
      {
        sessionId,
        themeId,
        isActive: true,
        isPlaying: Boolean(isPlaying),
        updatedAt: serverTimestamp(),
      },
      { merge: false },
    );
    return {};
  } catch (error) {
    const code = (error as { code?: string })?.code ?? '';
    if (code === 'resource-exhausted') {
      return { quotaExhausted: true };
    }
    // Non-blocking heartbeat error logged structurally
    try {
      handleFirestoreError(error, OperationType.WRITE, path);
    } catch {
      // Do not crash playback on transient presence network error
    }
    return {};
  }
}

export async function markPresenceInactive(sessionId: string, themeId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'livePresence', sessionId), {
      themeId,
      isActive: false,
      isPlaying: false,
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Ignore unload races
  }
}

/**
 * Syncs all 7 built-in Soniclet station themes into Firestore (zero embedded songs).
 * Skips any theme document that already exists so admin edits/blocks are never overwritten.
 */
export async function seedBuiltInThemesToFirestore(adminUid: string): Promise<{
  themesAdded: number;
}> {
  let themesAdded = 0;

  try {
    const existingThemesSnap = await getDocs(collection(db, 'themes'));
    const existingThemeIds = new Set(existingThemesSnap.docs.map((d) => d.id));

    const seedThemes = buildDefaultSeedThemes(BUILTIN_THEMES, adminUid);
    const missingThemes = seedThemes.filter((t) => !existingThemeIds.has(t.id));

    if (missingThemes.length > 0) {
      const themeBatch = writeBatch(db);
      for (const theme of missingThemes) {
        themeBatch.set(doc(db, 'themes', theme.id), {
          ...theme,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await themeBatch.commit();
      themesAdded = missingThemes.length;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'themes');
  }

  return { themesAdded };
}

/**
 * Batch-imports an entire playlist of songs into Firestore under a verified existing theme.
 * Safely chunks writes into batches of 200 docs and skips duplicates when requested.
 */
export async function bulkImportSongsToFirestore(
  adminUid: string,
  themeId: string,
  inputs: SongFormInput[],
  options: { skipExistingDuplicates?: boolean } = { skipExistingDuplicates: true },
): Promise<{
  addedCount: number;
  skippedCount: number;
}> {
  if (inputs.length === 0) {
    return { addedCount: 0, skippedCount: 0 };
  }

  let existingVideoIds = new Set<string>();
  if (options.skipExistingDuplicates) {
    try {
      const existingSnap = await getDocs(
        query(collection(db, 'songs'), where('themeId', '==', themeId)),
      );
      existingVideoIds = new Set(
        existingSnap.docs.map((d) => String((d.data() as FirestoreSongDoc).videoId ?? '')),
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'songs');
    }
  }

  const seenInBatch = new Set<string>();
  const sanitizedDocs: Array<Omit<FirestoreSongDoc, 'createdAt' | 'updatedAt'>> = [];
  let skippedCount = 0;
  const stamp = Date.now().toString(36);

  for (let i = 0; i < inputs.length; i++) {
    const raw = inputs[i];
    try {
      const payload = sanitizeSongPayload(
        {
          ...raw,
          themeId,
          id: `${themeId}_${raw.videoId}_${stamp}_${i}`
            .replace(/[^a-zA-Z0-9_-]/g, '')
            .slice(0, 128),
        },
        adminUid,
      );

      if (
        (options.skipExistingDuplicates && existingVideoIds.has(payload.videoId)) ||
        seenInBatch.has(payload.videoId)
      ) {
        skippedCount += 1;
        continue;
      }

      seenInBatch.add(payload.videoId);
      sanitizedDocs.push(payload);
    } catch {
      skippedCount += 1;
    }
  }

  let addedCount = 0;
  try {
    for (let i = 0; i < sanitizedDocs.length; i += 200) {
      const chunk = sanitizedDocs.slice(i, i + 200);
      const batch = writeBatch(db);
      for (const song of chunk) {
        batch.set(doc(db, 'songs', song.id), {
          ...song,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
      addedCount += chunk.length;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'songs');
  }

  return { addedCount, skippedCount };
}

export async function createThemeInFirestore(
  adminUid: string,
  input: ThemeFormInput,
): Promise<string> {
  const payload = sanitizeThemePayload(input, adminUid);
  const path = `themes/${payload.id}`;
  try {
    const ref = doc(db, 'themes', payload.id);
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      throw new Error(`A theme with slug "${payload.id}" already exists.`);
    }
    await setDoc(ref, {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return payload.id;
  } catch (error) {
    if (error instanceof Error && error.message.includes('already exists')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateThemeInFirestore(
  themeId: string,
  adminUid: string,
  input: ThemeFormInput,
): Promise<void> {
  const path = `themes/${themeId}`;
  try {
    const ref = doc(db, 'themes', themeId);
    const existingSnap = await getDoc(ref);
    const existingData = existingSnap.exists()
      ? (existingSnap.data() as Partial<FirestoreThemeDoc>)
      : undefined;

    const effectiveAdminUid =
      existingData?.createdBy && DOC_ID_REGEX.test(existingData.createdBy)
        ? existingData.createdBy
        : adminUid || auth.currentUser?.uid || 'admin';

    const sanitized = sanitizeThemePayload(
      {
        ...input,
        id: themeId,
        isBuiltIn: existingData?.isBuiltIn ?? input.isBuiltIn ?? false,
      },
      effectiveAdminUid,
    );

    const preservedCreatedAt = isFirestoreTimestampLike(existingData?.createdAt)
      ? existingData?.createdAt
      : serverTimestamp();

    await setDoc(ref, {
      ...sanitized,
      createdAt: preservedCreatedAt,
      updatedAt: serverTimestamp(),
    });
    clearLocalCatalogCache();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleThemeBlocked(
  themeId: string,
  isBlocked: boolean,
  existingTheme?: FirestoreThemeDoc,
): Promise<void> {
  const path = `themes/${themeId}`;
  try {
    const ref = doc(db, 'themes', themeId);
    let source = existingTheme;
    if (!source) {
      const snap = await getDoc(ref);
      if (snap.exists()) {
        source = snap.data() as FirestoreThemeDoc;
      }
    }

    if (source) {
      const effectiveCreator =
        source.createdBy && DOC_ID_REGEX.test(source.createdBy)
          ? source.createdBy
          : auth.currentUser?.uid || 'admin';

      const sanitized = sanitizeThemePayload(
        {
          id: themeId,
          slug: source.slug || themeId,
          name: source.name,
          hindiTitle: source.hindiTitle,
          topKicker: source.topKicker,
          subKicker: source.subKicker,
          description: source.description,
          sfxKind: source.sfxKind,
          sfxEnglishLabel: source.sfxEnglishLabel,
          sfxHindiLabel: source.sfxHindiLabel,
          moods: source.moods,
          bestTimePeriod: source.bestTimePeriod,
          accentColor: source.accentColor,
          bgColor: source.bgColor,
          heroShadow: source.heroShadow,
          isBuiltIn: source.isBuiltIn,
          isBlocked: Boolean(isBlocked),
          sortOrder: source.sortOrder,
          iconId: source.iconId ?? '',
          artworkMode: source.artworkMode ?? 'default',
          artworkPresetId: source.artworkPresetId ?? '',
          artworkUrl: source.artworkUrl ?? '',
        },
        effectiveCreator,
      );

      const preservedCreatedAt = isFirestoreTimestampLike(source.createdAt)
        ? source.createdAt
        : serverTimestamp();

      await setDoc(ref, {
        ...sanitized,
        createdAt: preservedCreatedAt,
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        isBlocked: Boolean(isBlocked),
        updatedAt: serverTimestamp(),
      });
    }
    clearLocalCatalogCache();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteThemeFromFirestore(themeId: string): Promise<void> {
  const path = `themes/${themeId}`;
  try {
    // Delete songs belonging to this theme first to keep catalog clean
    const songsSnap = await getDocs(
      query(collection(db, 'songs'), where('themeId', '==', themeId)),
    );
    if (!songsSnap.empty) {
      const batch = writeBatch(db);
      for (const s of songsSnap.docs) {
        batch.delete(s.ref);
      }
      await batch.commit();
    }
    await deleteDoc(doc(db, 'themes', themeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createSongInFirestore(
  adminUid: string,
  input: SongFormInput,
): Promise<string> {
  const payload = sanitizeSongPayload(input, adminUid);
  const path = `songs/${payload.id}`;
  try {
    await setDoc(doc(db, 'songs', payload.id), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return payload.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateSongInFirestore(
  songId: string,
  adminUid: string,
  input: SongFormInput,
): Promise<void> {
  const path = `songs/${songId}`;
  try {
    const ref = doc(db, 'songs', songId);
    const existingSnap = await getDoc(ref);
    const existingData = existingSnap.exists()
      ? (existingSnap.data() as Partial<FirestoreSongDoc>)
      : undefined;

    const effectiveCreator =
      existingData?.createdBy && DOC_ID_REGEX.test(existingData.createdBy)
        ? existingData.createdBy
        : adminUid || auth.currentUser?.uid || 'admin';

    const sanitized = sanitizeSongPayload({ ...input, id: songId }, effectiveCreator);
    const preservedCreatedAt = isFirestoreTimestampLike(existingData?.createdAt)
      ? existingData?.createdAt
      : serverTimestamp();

    await setDoc(ref, {
      ...sanitized,
      createdAt: preservedCreatedAt,
      updatedAt: serverTimestamp(),
    });
    clearLocalCatalogCache();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleSongBlocked(
  songId: string,
  isBlocked: boolean,
  existingSong?: FirestoreSongDoc,
): Promise<void> {
  const path = `songs/${songId}`;
  try {
    const ref = doc(db, 'songs', songId);
    let source = existingSong;
    if (!source) {
      const snap = await getDoc(ref);
      if (snap.exists()) {
        source = snap.data() as FirestoreSongDoc;
      }
    }

    if (source) {
      const effectiveCreator =
        source.createdBy && DOC_ID_REGEX.test(source.createdBy)
          ? source.createdBy
          : auth.currentUser?.uid || 'admin';

      const sanitized = sanitizeSongPayload(
        {
          id: songId,
          themeId: source.themeId,
          videoId: source.videoId,
          title: source.title,
          artist: source.artist,
          language: source.language,
          moods: source.moods,
          durationSec: source.durationSec,
          durationLabel: source.durationLabel,
          thumbnail: source.thumbnail,
          isBlocked: Boolean(isBlocked),
          sortOrder: source.sortOrder,
        },
        effectiveCreator,
      );

      const preservedCreatedAt = isFirestoreTimestampLike(source.createdAt)
        ? source.createdAt
        : serverTimestamp();

      await setDoc(ref, {
        ...sanitized,
        createdAt: preservedCreatedAt,
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        isBlocked: Boolean(isBlocked),
        updatedAt: serverTimestamp(),
      });
    }
    clearLocalCatalogCache();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteSongFromFirestore(songId: string): Promise<void> {
  const path = `songs/${songId}`;
  try {
    await deleteDoc(doc(db, 'songs', songId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function deleteSongsBatchFromFirestore(songIds: string[]): Promise<number> {
  if (songIds.length === 0) return 0;
  let deleted = 0;
  try {
    for (let i = 0; i < songIds.length; i += 200) {
      const chunk = songIds.slice(i, i + 200);
      const batch = writeBatch(db);
      for (const songId of chunk) {
        batch.delete(doc(db, 'songs', songId));
      }
      await batch.commit();
      deleted += chunk.length;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, 'songs');
  }
  return deleted;
}

export async function addAdminInFirestore(
  uid: string,
  email: string,
  displayName: string,
  role: 'superadmin' | 'admin' = 'admin',
): Promise<void> {
  const cleanUid = clampString(uid, 128);
  const cleanEmail = clampString(email, 254).toLowerCase();
  const cleanName = clampString(displayName || cleanEmail.split('@')[0], 120);
  if (!cleanUid || !DOC_ID_REGEX.test(cleanUid)) {
    throw new Error('Valid Firebase User UID is required (alphanumeric, _ or -).');
  }
  if (!cleanEmail || !cleanEmail.includes('@')) {
    throw new Error('Valid email address is required.');
  }
  const path = `admins/${cleanUid}`;
  try {
    await setDoc(doc(db, 'admins', cleanUid), {
      uid: cleanUid,
      email: cleanEmail,
      displayName: cleanName,
      role,
      isActive: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleAdminActive(uid: string, isActive: boolean): Promise<void> {
  const path = `admins/${uid}`;
  try {
    await updateDoc(doc(db, 'admins', uid), {
      isActive: Boolean(isActive),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeAdminInFirestore(uid: string): Promise<void> {
  const path = `admins/${uid}`;
  try {
    await deleteDoc(doc(db, 'admins', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
