import { useEffect, useMemo, useRef, useState } from 'react';
import {
  markPresenceInactive,
  subscribeLivePresence,
  upsertPresenceHeartbeat,
} from '../firebase/catalogService';
import type { FirestorePresenceDoc } from '../types/firebase';
import type { ThemeId } from '../types/radio';
import { aggregateActivePresence, presenceDocToMillis } from '../utils/firebaseCatalog';

const SESSION_STORAGE_KEY = 'soniclet-live-presence-session-id';
const HEARTBEAT_INTERVAL_MS = 22_000;
const ACTIVE_WINDOW_TTL_MS = 55_000;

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

export interface LivePresenceSnapshot {
  activeCount: number;
  countsByTheme: Record<string, number>;
  totalListeners: number;
}

/**
 * Dynamically links live listener counts to Firebase Firestore (`livePresence`),
 * publishing this tab's active theme heartbeat and subscribing to real-time counts
 * across every theme so both the public TopBar and Admin Panel stay synchronized.
 */
export function useThemePresence(
  activeThemeId: ThemeId,
  options?: { isPlaying?: boolean; trackSelf?: boolean },
): LivePresenceSnapshot {
  const isPlaying = Boolean(options?.isPlaying);
  const trackSelf = options?.trackSelf ?? true;

  const [sessions, setSessions] = useState<FirestorePresenceDoc[]>([]);
  const [tickNow, setTickNow] = useState(() => Date.now());
  const sessionIdRef = useRef<string>(getOrCreateSessionId());
  const activeThemeRef = useRef<string>(activeThemeId);
  const isPlayingRef = useRef<boolean>(isPlaying);

  activeThemeRef.current = activeThemeId;
  isPlayingRef.current = isPlaying;

  // Subscribe to all active livePresence documents from Firestore
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const unsubscribe = subscribeLivePresence((docs) => {
      setSessions(docs);
      setTickNow(Date.now());
    });
    const refreshTimer = window.setInterval(() => {
      setTickNow(Date.now());
    }, 15_000);
    return () => {
      unsubscribe();
      window.clearInterval(refreshTimer);
    };
  }, []);

  // Publish heartbeats for this listener tab while on a station page
  useEffect(() => {
    if (typeof window === 'undefined' || !trackSelf) return;

    const sessionId = sessionIdRef.current;

    const pushHeartbeat = () => {
      if (document.visibilityState === 'hidden') return;
      void upsertPresenceHeartbeat(sessionId, activeThemeRef.current, isPlayingRef.current);
    };

    pushHeartbeat();
    const intervalId = window.setInterval(pushHeartbeat, HEARTBEAT_INTERVAL_MS);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        pushHeartbeat();
      }
    };

    const handleUnload = () => {
      void markPresenceInactive(sessionId, activeThemeRef.current);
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

  // Immediately update Firestore heartbeat when user switches theme or play state
  useEffect(() => {
    if (typeof window === 'undefined' || !trackSelf) return;
    void upsertPresenceHeartbeat(sessionIdRef.current, activeThemeId, isPlaying);
  }, [activeThemeId, isPlaying, trackSelf]);

  return useMemo(() => {
    const normalized = sessions.map((doc) => ({
      sessionId: doc.sessionId,
      themeId: doc.themeId,
      isActive: doc.isActive,
      updatedAtMs: presenceDocToMillis(doc),
    }));
    const aggregated = aggregateActivePresence(normalized, tickNow, ACTIVE_WINDOW_TTL_MS);

    const rawActive = aggregated.countsByTheme[activeThemeId] ?? 0;
    const activeCount = trackSelf ? Math.max(1, rawActive) : rawActive;

    return {
      activeCount,
      countsByTheme: aggregated.countsByTheme,
      totalListeners: trackSelf ? Math.max(1, aggregated.totalListeners) : aggregated.totalListeners,
    };
  }, [sessions, tickNow, activeThemeId, trackSelf]);
}
