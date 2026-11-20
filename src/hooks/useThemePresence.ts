import { useEffect, useRef, useState } from 'react';
import type { ThemeId } from '../types/radio';

type PresenceCounts = Partial<Record<ThemeId, number>>;

interface PresenceMessage {
  type?: string;
  counts?: PresenceCounts;
  total?: number;
}

const API_BASE = ((import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '').replace(
  /\/+$/,
  '',
);
const WS_BASE = ((import.meta.env.VITE_WS_BASE_URL as string | undefined) ?? '').replace(
  /\/+$/,
  '',
);

function buildPresenceWsUrl(themeId: ThemeId): string {
  const query = `?theme=${encodeURIComponent(themeId)}`;
  if (WS_BASE) {
    return `${WS_BASE}/ws/presence${query}`;
  }
  if (API_BASE) {
    const wsFromApi = API_BASE.replace(/^http:/i, 'ws:').replace(/^https:/i, 'wss:');
    return `${wsFromApi}/ws/presence${query}`;
  }
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${protocol}//${window.location.host}/ws/presence${query}`;
}

/**
 * Maintains a real WebSocket presence connection to /ws/presence so every user
 * sees the live server-authoritative listener count for the active theme.
 * On static hosts like GitHub Pages (without a WebSocket backend configured),
 * gracefully avoids noisy reconnect errors while showing the active listener.
 */
export function useThemePresence(activeThemeId: ThemeId): number {
  const [counts, setCounts] = useState<PresenceCounts>({});
  const activeThemeRef = useRef<ThemeId>(activeThemeId);
  const wsRef = useRef<WebSocket | null>(null);

  activeThemeRef.current = activeThemeId;

  useEffect(() => {
    if (typeof window === 'undefined') return;

    let disposed = false;
    let reconnectTimer: number | null = null;
    let reconnectAttempt = 0;

    const connect = () => {
      if (disposed) return;

      const wsUrl = buildPresenceWsUrl(activeThemeRef.current);

      let socket: WebSocket;
      try {
        socket = new WebSocket(wsUrl);
      } catch {
        scheduleReconnect();
        return;
      }

      wsRef.current = socket;

      socket.addEventListener('open', () => {
        reconnectAttempt = 0;
        if (socket.readyState === WebSocket.OPEN) {
          socket.send(
            JSON.stringify({
              type: 'presence:join',
              themeId: activeThemeRef.current,
            }),
          );
        }
      });

      socket.addEventListener('message', (event) => {
        try {
          const data = JSON.parse(String(event.data)) as PresenceMessage;
          if (data.type === 'presence:sync' && data.counts) {
            setCounts(data.counts);
          }
        } catch {
          // Ignore malformed payloads
        }
      });

      socket.addEventListener('close', () => {
        if (wsRef.current === socket) {
          wsRef.current = null;
        }
        if (!disposed) {
          scheduleReconnect();
        }
      });

      socket.addEventListener('error', () => {
        try {
          socket.close();
        } catch {
          // Ignore
        }
      });
    };

    const scheduleReconnect = () => {
      if (disposed || reconnectTimer !== null || reconnectAttempt >= 6) return;
      const delay = Math.min(5000, 1000 * Math.pow(1.6, reconnectAttempt));
      reconnectAttempt += 1;
      reconnectTimer = window.setTimeout(() => {
        reconnectTimer = null;
        connect();
      }, delay);
    };

    // Check if live presence backend is available before opening WebSocket
    // (prevents console errors on static hosts such as GitHub Pages).
    const presenceApiUrl = `${API_BASE}/api/presence`;
    if (WS_BASE) {
      connect();
    } else {
      fetch(presenceApiUrl, { headers: { Accept: 'application/json' } })
        .then(async (res) => {
          const contentType = res.headers.get('content-type') ?? '';
          if (!res.ok || !contentType.includes('application/json')) {
            return null;
          }
          return (await res.json()) as { counts?: PresenceCounts };
        })
        .then((data) => {
          if (disposed || !data?.counts) return;
          setCounts((prev) => (Object.keys(prev).length === 0 ? data.counts! : prev));
          connect();
        })
        .catch(() => {
          // Static host or offline — stay cleanly on local listener count
        });
    }

    const handleBeforeUnload = () => {
      try {
        wsRef.current?.close();
      } catch {
        // Ignore
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      disposed = true;
      window.removeEventListener('beforeunload', handleBeforeUnload);
      if (reconnectTimer !== null) {
        window.clearTimeout(reconnectTimer);
      }
      if (wsRef.current) {
        try {
          wsRef.current.close();
        } catch {
          // Ignore
        }
        wsRef.current = null;
      }
    };
  }, []);

  // Notify server immediately whenever the user switches to a different theme page
  useEffect(() => {
    const socket = wsRef.current;
    if (socket && socket.readyState === WebSocket.OPEN) {
      socket.send(
        JSON.stringify({
          type: 'presence:join',
          themeId: activeThemeId,
        }),
      );
    }
  }, [activeThemeId]);

  const rawCount = counts[activeThemeId];
  return typeof rawCount === 'number' && rawCount > 0 ? rawCount : 1;
}
