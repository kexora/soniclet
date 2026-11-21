import { useEffect, useMemo, useRef, useState } from 'react';
import {
  fetchAllThemesLiveCounts,
  fetchThemeLiveCount,
  markPresenceInactive,
  upsertPresenceHeartbeat,
} from '../firebase/catalogService';
import type { ThemeId } from '../types/radio';

const SESSION_STORAGE_KEY = 'soniclet-live-presence-session-id';
const COUNT_CACHE_PREFIX = 'soniclet-live-count-v2:';

// Ultra-low-cost free-tier cadence (prevents O(N^2) read/write explosions at 100k+ listeners):
// - Zero `onSnapshot` listeners on `livePresence`
// - `getCountFromServer` counts up to 1,000 active sessions per 1 Firestore read
// - 180s heartbeat interval + automatic sampling at high concurrency
const HEARTBEAT_INTERVAL_MS = 180_000;
const COUNT_POLL_INTERVAL_MS = 120_000;
const ADMIN_POLL_INTERVAL_MS = 60_000;
const COUNT_CACHE_TTL_MS = 90_000;

function getOrCreateSessionId(): string {
  if (typeof window === 'undefined') return 'sess_server_preview';
  try {
    const existing = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (existing && /^[a-zA-Z0-9_-]{12,64}$/.test(existing)) {
      return existing;
    }
    const randomPart =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID().replace(/-/g, '')
        : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;
    const nextId = `sess_${randomPart}`.slice(0, 48);
    window.sessionStorage.setItem(SESSION_STORAGE_KEY, nextId);
    return nextId;
  } catch {
    return `sess_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  }
}

function hashSessionSlot(sessionId: string): number {
  let hash = 2166136261;
  for (let i = 0; i < sessionId.length; i++) {
    hash ^= sessionId.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash) % 100;
}

function readCachedCount(themeId: string): number | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(`${COUNT_CACHE_PREFIX}${themeId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { count?: number; ts?: number };
    if (typeof parsed.count !== 'number' || typeof parsed.ts !== 'number') return null;
    if (Date.now() - parsed.ts > COUNT_CACHE_TTL_MS) return null;
    return parsed.count;
  } catch {
    return null;
  }
}

function writeCachedCount(themeId: string, count: number): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(
      `${COUNT_CACHE_PREFIX}${themeId}`,
      JSON.stringify({ count, ts: Date.now() }),
    );
  } catch {
    // ignore storage errors
  }
}

export interface LivePresenceSnapshot {
  activeCount: number;
  countsByTheme: Record<string, number>;
  totalListeners: number;
}

/**
 * 100,000+ Concurrent Listener Presence Engine (Free-Tier Spark Friendly):
 * - NEVER attaches `onSnapshot` to `livePresence` (eliminates O(N^2) read explosion & browser lag).
 * - Uses Firestore `getCountFromServer` (1 read per 1,000 docs) cached for 90s in sessionStorage.
 * - Throttles heartbeats to 3-minute intervals with adaptive sampling when concurrent listeners surge.
 * - Audio playback is 100% decoupled from presence writes so quota limits can never interrupt music.
 */
export function useThemePresence(
  activeThemeId: ThemeId,
  options?: {
    isPlaying?: boolean;
    trackSelf?: boolean;
    adminThemeIds?: string[];
  },
): LivePresenceSnapshot {
  const isPlaying = Boolean(options?.isPlaying);
  const trackSelf = options?.trackSelf ?? true;
  const adminThemeIdsKey = (options?.adminThemeIds ?? []).join(',');

  const [countsByTheme, setCountsByTheme] = useState<Record<string, number>>(() => {
    const cached = readCachedCount(activeThemeId);
    return cached !== null ? { [activeThemeId]: cached } : {};
  });
  const [totalListeners, setTotalListeners] = useState<number>(0);

  const sessionIdRef = useRef<string>(getOrCreateSessionId());
  const sessionSlotRef = useRef<number>(hashSessionSlot(sessionIdRef.current));
  const activeThemeRef = useRef<string>(activeThemeId);
  const isPlayingRef = useRef<boolean>(isPlaying);
  const wrotePresenceRef = useRef<boolean>(false);
  const quotaPausedRef = useRef<boolean>(false);
  const lastRawCountRef = useRef<number>(countsByTheme[activeThemeId] ?? 0);

  activeThemeRef.current = activeThemeId;
  isPlayingRef.current = isPlaying;

  // Poll aggregated counts lazily using `getCountFromServer` (1 read per 1,000 active sessions)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    let cancelled = false;

    if (!trackSelf) {
      // Admin dashboard mode: aggregate counts across all configured themes
      const themeIds = adminThemeIdsKey ? adminThemeIdsKey.split(',').filter(Boolean) : [];
      if (themeIds.length === 0) return;

      const refreshAdminCounts = async () => {
        if (document.visibilityState === 'hidden') return;
        const result = await fetchAllThemesLiveCounts(themeIds);
        if (cancelled) return;
        setCountsByTheme(result.countsByTheme);
        setTotalListeners(result.totalListeners);
      };

      void refreshAdminCounts();
      const timer = window.setInterval(() => {
        void refreshAdminCounts();
      }, ADMIN_POLL_INTERVAL_MS);

      return () => {
        cancelled = true;
        window.clearInterval(timer);
      };
    }

    // Public listener mode: only count the currently active theme (1 lightweight read every 2 min)
    const refreshThemeCount = async (useCacheFirst: boolean) => {
      if (document.visibilityState === 'hidden') return;
      const targetTheme = activeThemeRef.current;
      if (useCacheFirst) {
        const cached = readCachedCount(targetTheme);
        if (cached !== null) {
          lastRawCountRef.current = cached;
          setCountsByTheme((prev) => ({ ...prev, [targetTheme]: cached }));
          setTotalListeners(cached);
          return;
        }
      }
      const count = await fetchThemeLiveCount(targetTheme);
      if (cancelled) return;
      lastRawCountRef.current = count;
      writeCachedCount(targetTheme, count);
      setCountsByTheme((prev) => ({ ...prev, [targetTheme]: count }));
      setTotalListeners(count);
    };

    void refreshThemeCount(true);
    const timer = window.setInterval(() => {
      void refreshThemeCount(false);
    }, COUNT_POLL_INTERVAL_MS);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [activeThemeId, trackSelf, adminThemeIdsKey]);

  // Throttled, adaptive-sampled heartbeat writes (zero writes if sampled out or quota-paused)
  useEffect(() => {
    if (typeof window === 'undefined' || !trackSelf) return;

    const sessionId = sessionIdRef.current;

    const shouldPublishHeartbeat = (): boolean => {
      if (quotaPausedRef.current) return false;
      if (document.visibilityState === 'hidden') return false;
      // Adaptive deterministic sampling protects Firebase Spark daily write quota at massive concurrency
      const currentLoad = lastRawCountRef.current;
      const sampleRate = currentLoad >= 200 ? 20 : currentLoad >= 40 ? 5 : 1;
      return sessionSlotRef.current % sampleRate === 0;
    };

    const pushHeartbeat = async () => {
      if (!shouldPublishHeartbeat()) return;
      wrotePresenceRef.current = true;
      const res = await upsertPresenceHeartbeat(
        sessionId,
        activeThemeRef.current,
        isPlayingRef.current,
      );
      if (res.quotaExhausted) {
        quotaPausedRef.current = true;
      }
    };

    void pushHeartbeat();
    const intervalId = window.setInterval(() => {
      void pushHeartbeat();
    }, HEARTBEAT_INTERVAL_MS);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void pushHeartbeat();
      }
    };

    const handleUnload = () => {
      if (wrotePresenceRef.current && !quotaPausedRef.current) {
        void markPresenceInactive(sessionId, activeThemeRef.current);
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pagehide', handleUnload);
    window.addEventListener('beforeunload', handleUnload);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pagehide', handleUnload);
      window.removeEventListener('beforeunload', handleUnload);
    };
  }, [trackSelf]);

  // Update active theme in presence when user manually switches stations
  useEffect(() => {
    if (typeof window === 'undefined' || !trackSelf) return;
    if (!wrotePresenceRef.current || quotaPausedRef.current) return;
    void upsertPresenceHeartbeat(sessionIdRef.current, activeThemeId, isPlaying);
  }, [activeThemeId, trackSelf, isPlaying]);

  return useMemo(() => {
    const rawActive = countsByTheme[activeThemeId] ?? 0;
    const activeCount = trackSelf ? Math.max(1, rawActive) : rawActive;

    return {
      activeCount,
      countsByTheme,
      totalListeners: trackSelf ? Math.max(1, totalListeners) : totalListeners,
    };
  }, [countsByTheme, totalListeners, activeThemeId, trackSelf]);
}
