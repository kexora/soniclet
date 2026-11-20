import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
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
  FirestoreSongDoc,
  FirestoreThemeDoc,
  SongFormInput,
  ThemeFormInput,
} from '../types/firebase';
import {
  buildDefaultSeedThemes,
  clampString,
  DOC_ID_REGEX,
  extractBuiltInSongsForTheme,
  sanitizeSongPayload,
  sanitizeThemePayload,
} from '../utils/firebaseCatalog';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  handleFirestoreError,
  OperationType,
} from './config';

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

export async function upsertPresenceHeartbeat(
  sessionId: string,
  themeId: string,
  isPlaying: boolean,
): Promise<void> {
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
  } catch (error) {
    // Non-blocking heartbeat error logged structurally
    try {
      handleFirestoreError(error, OperationType.WRITE, path);
    } catch {
      // Do not crash playback on transient presence network error
    }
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
 * Seeds all 7 built-in Soniclet themes and all their existing built-in songs into Firestore.
 * Skips any theme/song document that already exists so admin edits/blocks are never overwritten.
 */
export async function seedBuiltInLibraryToFirestore(adminUid: string): Promise<{
  themesAdded: number;
  songsAdded: number;
}> {
  let themesAdded = 0;
  let songsAdded = 0;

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

  // Step 2: Seed songs AFTER themes are committed so exists(/themes/$(themeId)) passes
  try {
    const existingSongsSnap = await getDocs(collection(db, 'songs'));
    const existingSongIds = new Set(existingSongsSnap.docs.map((d) => d.id));

    const allBuiltInSongs = BUILTIN_THEMES.flatMap((theme) =>
      extractBuiltInSongsForTheme(theme, adminUid),
    );
    const missingSongs = allBuiltInSongs.filter((s) => !existingSongIds.has(s.id));

    // Firestore batch limit is 500 operations; chunk safely at 300
    for (let i = 0; i < missingSongs.length; i += 300) {
      const chunk = missingSongs.slice(i, i + 300);
      const songBatch = writeBatch(db);
      for (const song of chunk) {
        songBatch.set(doc(db, 'songs', song.id), {
          ...song,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await songBatch.commit();
      songsAdded += chunk.length;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'songs');
  }

  return { themesAdded, songsAdded };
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
  const sanitized = sanitizeThemePayload({ ...input, id: themeId }, adminUid);
  const path = `themes/${themeId}`;
  try {
    await updateDoc(doc(db, 'themes', themeId), {
      slug: sanitized.slug,
      name: sanitized.name,
      hindiTitle: sanitized.hindiTitle,
      topKicker: sanitized.topKicker,
      subKicker: sanitized.subKicker,
      description: sanitized.description,
      sfxKind: sanitized.sfxKind,
      sfxEnglishLabel: sanitized.sfxEnglishLabel,
      sfxHindiLabel: sanitized.sfxHindiLabel,
      moods: sanitized.moods,
      bestTimePeriod: sanitized.bestTimePeriod,
      accentColor: sanitized.accentColor,
      bgColor: sanitized.bgColor,
      heroShadow: sanitized.heroShadow,
      isBlocked: sanitized.isBlocked,
      sortOrder: sanitized.sortOrder,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleThemeBlocked(themeId: string, isBlocked: boolean): Promise<void> {
  const path = `themes/${themeId}`;
  try {
    await updateDoc(doc(db, 'themes', themeId), {
      isBlocked: Boolean(isBlocked),
      updatedAt: serverTimestamp(),
    });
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
  const sanitized = sanitizeSongPayload({ ...input, id: songId }, adminUid);
  const path = `songs/${songId}`;
  try {
    await updateDoc(doc(db, 'songs', songId), {
      themeId: sanitized.themeId,
      videoId: sanitized.videoId,
      title: sanitized.title,
      artist: sanitized.artist,
      language: sanitized.language,
      moods: sanitized.moods,
      durationSec: sanitized.durationSec,
      durationLabel: sanitized.durationLabel,
      thumbnail: sanitized.thumbnail,
      isBlocked: sanitized.isBlocked,
      sortOrder: sanitized.sortOrder,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleSongBlocked(songId: string, isBlocked: boolean): Promise<void> {
  const path = `songs/${songId}`;
  try {
    await updateDoc(doc(db, 'songs', songId), {
      isBlocked: Boolean(isBlocked),
      updatedAt: serverTimestamp(),
    });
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
