import { useEffect, useMemo, useRef, useState } from 'react';
import type { ThemeId } from '../types/radio';

const API_BASE = ((import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '').replace(
  /\/+$/,
  '',
);
const WS_BASE = ((import.meta.env.VITE_WS_BASE_URL as string | undefined) ?? '').replace(
  /\/+$/,
  '',
);

const POLL_INTERVAL_MS = 60_000;

export interface LivePresenceSnapshot {
  activeCount: number;
  countsByTheme: Record<string, number>;
  totalListeners: number;
}

function buildPresenceWsUrl(themeId: string): string | null {
  if (typeof window === 'undefined') return null;
  if (WS_BASE) {
    return `${WS_BASE}/ws/presence?theme=${encodeURIComponent(themeId)}`;
  }
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${window.location.host}/ws/presence?theme=${encodeURIComponent(themeId)}`;
}

/**
 * Live listener presence hook backed by WebSocket (`/ws/presence`) and `/api/presence`
 * when a live Node presence server is available, falling back silently with zero errors
 * on static Cloudflare Pages deployments.
 */
export function useThemePresence(
  activeThemeId: ThemeId,
  options?: {
    isPlaying?: boolean;
    trackSelf?: boolean;
    adminThemeIds?: string[];
    hasPresenceWs?: boolean;
  },
): LivePresenceSnapshot {
  const trackSelf = options?.trackSelf ?? true;
  const hasPresenceWs = options?.hasPresenceWs ?? false;

  const [countsByTheme, setCountsByTheme] = useState<Record<string, number>>({});
  const [totalListeners, setTotalListeners] = useState<number>(0);

  const wsRef = useRef<WebSocket | null>(null);
  const activeThemeRef = useRef<string>(activeThemeId);
  activeThemeRef.current = activeThemeId;

  useEffect(() => {
    if (typeof window === 'undefined' || !hasPresenceWs) return;
    let cancelled = false;
    let pollTimer: number | null = null;

    const refreshFromApi = async () => {
      if (document.visibilityState === 'hidden') return;
      try {
        const res = await fetch(`${API_BASE}/api/presence`, {
          headers: { Accept: 'application/json' },
        });
        if (!res.ok || !(res.headers.get('content-type') ?? '').includes('application/json')) {
          return;
        }
        const data = (await res.json()) as {
          counts?: Record<string, number>;
          total?: number;
        };
        if (cancelled) return;
        if (data.counts && typeof data.counts === 'object') {
          setCountsByTheme(data.counts);
        }
        if (typeof data.total === 'number') {
          setTotalListeners(data.total);
        }
      } catch {
        // Silent fallback on static hosting or offline state
      }
    };

    const wsUrl = buildPresenceWsUrl(activeThemeRef.current);
    if (wsUrl) {
      try {
        const socket = new WebSocket(wsUrl);
        wsRef.current = socket;

        socket.addEventListener('message', (event) => {
          if (cancelled) return;
          try {
            const msg = JSON.parse(String(event.data)) as {
              type?: string;
              counts?: Record<string, number>;
              total?: number;
            };
            if (msg.type === 'presence:sync') {
              if (msg.counts) setCountsByTheme(msg.counts);
              if (typeof msg.total === 'number') setTotalListeners(msg.total);
            }
          } catch {
            // Ignore malformed socket frames
          }
        });

        socket.addEventListener('error', () => {
          // Silent fallback to polling/local count
        });
      } catch {
        // Silent fallback if WebSocket blocked
      }
    }

    void refreshFromApi();
    pollTimer = window.setInterval(() => {
      void refreshFromApi();
    }, POLL_INTERVAL_MS);

    return () => {
      cancelled = true;
      if (pollTimer !== null) window.clearInterval(pollTimer);
      const sock = wsRef.current;
      wsRef.current = null;
      if (sock && (sock.readyState === WebSocket.OPEN || sock.readyState === WebSocket.CONNECTING)) {
        try {
          sock.close();
        } catch {
          // Ignore close errors
        }
      }
    };
  }, [hasPresenceWs]);

  // Notify WebSocket room when user switches theme
  useEffect(() => {
    const sock = wsRef.current;
    if (!trackSelf || !sock || sock.readyState !== WebSocket.OPEN) return;
    try {
      sock.send(
        JSON.stringify({
          type: 'presence:join',
          themeId: activeThemeId,
        }),
      );
    } catch {
      // Ignore transient send error
    }
  }, [activeThemeId, trackSelf]);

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
