import type { MoodTag, TrackItem } from '../types/radio';
import {
  formatDurationSeconds,
  inferTrackLanguage,
  inferTrackMoods,
} from './playlistParser';

interface YTPlaylistPlayer {
  cuePlaylist?: (opts: { listType: string; list: string; index?: number }) => void;
  getPlaylist?: () => string[] | null;
  destroy?: () => void;
}

interface YTGlobal {
  Player: new (
    element: HTMLElement | string,
    options: {
      height?: string | number;
      width?: string | number;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: (event: { target: YTPlaylistPlayer }) => void;
        onStateChange?: (event: { data: number; target: YTPlaylistPlayer }) => void;
        onError?: (event: { data: number }) => void;
      };
    },
  ) => YTPlaylistPlayer;
}

export interface VideoOEmbedInfo {
  title: string;
  artist: string;
  thumbnail: string;
}

export interface PlaylistFetchOptions {
  apiBase?: string;
  explicitLanguage?: string;
  explicitMood?: MoodTag;
  fallbackMoods?: MoodTag[];
  onProgress?: (message: string) => void;
}

export interface MultiPlaylistFetchResult {
  tracks: TrackItem[];
  playlistTitles: string[];
  failedPlaylists: Array<{ playlistId: string; reason: string }>;
  usedClientFallback: boolean;
}

let ytApiReadyPromise: Promise<boolean> | null = null;

function ensureYouTubeIframeApiForImport(): Promise<boolean> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.resolve(false);
  }
  const win = window as unknown as { YT?: YTGlobal; onYouTubeIframeAPIReady?: () => void };
  if (win.YT?.Player) return Promise.resolve(true);
  if (ytApiReadyPromise) return ytApiReadyPromise;

  ytApiReadyPromise = new Promise<boolean>((resolve) => {
    let settled = false;
    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      resolve(ok);
    };

    const existing = document.querySelector('script[src*="youtube.com/iframe_api"]');
    if (!existing) {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      script.onerror = () => finish(false);
      document.head.appendChild(script);
    }

    const prevCallback = win.onYouTubeIframeAPIReady;
    win.onYouTubeIframeAPIReady = () => {
      try {
        prevCallback?.();
      } catch {
        // Ignore previous callback error
      }
      finish(Boolean(win.YT?.Player));
    };

    // Also poll in case the script was already loaded by YouTubePlayerEngine
    const pollId = window.setInterval(() => {
      if (win.YT?.Player) {
        window.clearInterval(pollId);
        finish(true);
      }
    }, 150);

    window.setTimeout(() => {
      window.clearInterval(pollId);
      finish(Boolean(win.YT?.Player));
    }, 7000);
  });

  return ytApiReadyPromise;
}

/**
 * Resolves all video IDs inside a public/unlisted YouTube or YT Music playlist
 * directly inside the browser using the official YouTube IFrame Player API.
 * Works on static hosts (no backend server, no CORS issues, no API key required).
 */
async function extractPlaylistVideoIdsViaIframe(playlistId: string): Promise<string[]> {
  const ready = await ensureYouTubeIframeApiForImport();
  const win = window as unknown as { YT?: YTGlobal };
  if (!ready || !win.YT?.Player) {
    return [];
  }

  const hostDiv = document.createElement('div');
  hostDiv.style.position = 'fixed';
  hostDiv.style.left = '-9999px';
  hostDiv.style.top = '-9999px';
  hostDiv.style.width = '2px';
  hostDiv.style.height = '2px';
  hostDiv.style.opacity = '0';
  hostDiv.style.pointerEvents = 'none';
  hostDiv.setAttribute('aria-hidden', 'true');

  const mountEl = document.createElement('div');
  hostDiv.appendChild(mountEl);
  document.body.appendChild(hostDiv);

  const playerHolder: { current: YTPlaylistPlayer | null } = { current: null };

  try {
    return await new Promise<string[]>((resolve) => {
      let settled = false;
      let pollTimer: number | null = null;
      let timeoutTimer: number | null = null;

      const finish = (ids: string[]) => {
        if (settled) return;
        settled = true;
        if (pollTimer !== null) window.clearInterval(pollTimer);
        if (timeoutTimer !== null) window.clearTimeout(timeoutTimer);
        resolve(ids);
      };

      const tryReadIds = (target?: YTPlaylistPlayer | null) => {
        try {
          const list = target?.getPlaylist?.();
          if (Array.isArray(list) && list.length > 0) {
            const valid = Array.from(
              new Set(list.filter((id) => typeof id === 'string' && /^[A-Za-z0-9_-]{11}$/.test(id))),
            );
            if (valid.length > 0) {
              finish(valid);
              return true;
            }
          }
        } catch {
          // Player not ready yet
        }
        return false;
      };

      playerHolder.current = new win.YT!.Player(mountEl, {
        width: 200,
        height: 200,
        playerVars: {
          listType: 'playlist',
          list: playlistId,
          autoplay: 0,
          controls: 0,
          origin: window.location.origin,
        },
        events: {
          onReady: (evt) => {
            if (tryReadIds(evt.target)) return;
            try {
              evt.target.cuePlaylist?.({ listType: 'playlist', list: playlistId, index: 0 });
            } catch {
              // Ignore cue errors
            }
            pollTimer = window.setInterval(() => {
              tryReadIds(evt.target);
            }, 220);
          },
          onStateChange: (evt) => {
            tryReadIds(evt.target);
          },
          onError: () => {
            // Some playlists report an error on video 0 (e.g. embed-restricted) while still returning the full list
            if (!tryReadIds(playerHolder.current)) {
              window.setTimeout(() => {
                if (!tryReadIds(playerHolder.current)) finish([]);
              }, 800);
            }
          },
        },
      });

      timeoutTimer = window.setTimeout(() => {
        tryReadIds(playerHolder.current);
        finish([]);
      }, 9000);
    });
  } finally {
    try {
      playerHolder.current?.destroy?.();
    } catch {
      // Ignore cleanup errors
    }
    hostDiv.remove();
  }
}

async function fetchJsonWithTimeout<T>(url: string, timeoutMs = 5500): Promise<T | null> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return null;
    const contentType = res.headers.get('content-type') ?? '';
    if (!contentType.includes('json') && !contentType.includes('text/plain')) {
      return null;
    }
    return (await res.json()) as T;
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

/**
 * Resolves YouTube song titles & artists for a batch of video IDs.
 * Tries the Express oEmbed batch route first; seamlessly falls back to CORS-enabled
 * noembed.com / YouTube oEmbed directly in the browser on static hosts.
 */
export async function enrichYouTubeVideoMetadata(
  videoIds: string[],
  apiBase = '',
  onProgress?: (resolved: number, total: number) => void,
): Promise<Record<string, VideoOEmbedInfo>> {
  const uniqueIds = Array.from(new Set(videoIds.filter((id) => /^[A-Za-z0-9_-]{11}$/.test(id))));
  const result: Record<string, VideoOEmbedInfo> = {};
  if (uniqueIds.length === 0) return result;

  // Attempt 1: Local / deployed Express batch endpoint (fastest)
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 5000);
    const res = await fetch(`${apiBase}/api/youtube/oembed-batch`, {
      method: 'POST',
      signal: controller.signal,
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ videoIds: uniqueIds.slice(0, 80) }),
    });
    window.clearTimeout(timer);
    if (res.ok && (res.headers.get('content-type') ?? '').includes('application/json')) {
      const data = (await res.json()) as { items?: Record<string, VideoOEmbedInfo> };
      if (data.items && Object.keys(data.items).length > 0) {
        Object.assign(result, data.items);
        if (Object.keys(result).length >= uniqueIds.length) {
          onProgress?.(uniqueIds.length, uniqueIds.length);
          return result;
        }
      }
    }
  } catch {
    // Static host or offline backend — proceed to browser-native oEmbed
  }

  // Attempt 2: Direct browser-side CORS-friendly oEmbed via noembed.com (batched)
  const remaining = uniqueIds.filter((id) => !result[id]);
  let completed = uniqueIds.length - remaining.length;
  const BATCH_SIZE = 6;

  for (let i = 0; i < remaining.length; i += BATCH_SIZE) {
    const chunk = remaining.slice(i, i + BATCH_SIZE);
    await Promise.all(
      chunk.map(async (vid) => {
        const watchUrl = encodeURIComponent(`https://www.youtube.com/watch?v=${vid}`);
        let payload = await fetchJsonWithTimeout<{
          title?: string;
          author_name?: string;
          thumbnail_url?: string;
          error?: string;
        }>(`https://noembed.com/embed?url=${watchUrl}`, 5000);

        if (!payload?.title || payload.error) {
          payload = await fetchJsonWithTimeout<{
            title?: string;
            author_name?: string;
            thumbnail_url?: string;
          }>(`https://www.youtube.com/oembed?url=${watchUrl}&format=json`, 4500);
        }

        if (payload?.title) {
          result[vid] = {
            title: payload.title.trim(),
            artist: (payload.author_name || 'YouTube Music').replace(/ - Topic$/i, '').trim(),
            thumbnail: payload.thumbnail_url || `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`,
          };
        }
        completed += 1;
        onProgress?.(completed, uniqueIds.length);
      }),
    );
  }

  return result;
}

async function fetchSinglePlaylist(
  playlistId: string,
  options: PlaylistFetchOptions,
): Promise<{
  playlistTitle: string;
  tracks: TrackItem[];
  usedClientFallback: boolean;
}> {
  const apiBase = options.apiBase ?? '';

  // Layer 1: Try Express backend /api/playlist first
  try {
    const params = new URLSearchParams({ urlOrId: playlistId });
    if (options.explicitLanguage && options.explicitLanguage !== 'auto') {
      params.set('language', options.explicitLanguage);
    }
    if (options.explicitMood) {
      params.set('mood', options.explicitMood);
    }

    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 9000);
    const res = await fetch(`${apiBase}/api/playlist?${params.toString()}`, {
      signal: controller.signal,
      credentials: 'include',
      headers: { Accept: 'application/json' },
    });
    window.clearTimeout(timer);

    const contentType = res.headers.get('content-type') ?? '';
    if (res.ok && contentType.includes('application/json')) {
      const payload = (await res.json()) as {
        playlistTitle?: string | null;
        tracks?: TrackItem[];
      };
      if (payload.tracks && payload.tracks.length > 0) {
        return {
          playlistTitle: payload.playlistTitle || `Playlist ${playlistId}`,
          tracks: payload.tracks,
          usedClientFallback: false,
        };
      }
    }
  } catch {
    // Fall through to browser-native YouTube IFrame API extractor
  }

  // Layer 2: Browser-native YouTube IFrame API extractor (works on static hosts with zero CORS)
  options.onProgress?.(`Loading tracks from YouTube (${playlistId.slice(0, 12)}...)`);
  const videoIds = await extractPlaylistVideoIdsViaIframe(playlistId);

  if (videoIds.length === 0) {
    throw new Error(
      `Could not load tracks for playlist "${playlistId}". Ensure the playlist is Public or Unlisted and try again.`,
    );
  }

  options.onProgress?.(`Resolving titles for ${videoIds.length} songs...`);
  const metaMap = await enrichYouTubeVideoMetadata(videoIds, apiBase, (done, total) => {
    options.onProgress?.(`Resolving song titles (${done}/${total})...`);
  });

  const fallbackMoods = options.fallbackMoods?.length ? options.fallbackMoods : (['relaxed'] as MoodTag[]);
  const tracks: TrackItem[] = videoIds.map((vid, idx) => {
    const meta = metaMap[vid];
    const title = meta?.title || `YouTube Track (${vid})`;
    const artist = meta?.artist || 'YouTube Music';
    const inferredMoods = inferTrackMoods(title, artist, fallbackMoods);
    const moods = options.explicitMood
      ? Array.from(new Set([options.explicitMood, ...inferredMoods]))
      : inferredMoods;

    return {
      id: `yt-client-${vid}-${idx}`,
      videoId: vid,
      title,
      artist,
      durationSec: 225,
      durationLabel: formatDurationSeconds(225),
      thumbnail: meta?.thumbnail || `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`,
      language: inferTrackLanguage(title, artist, options.explicitLanguage),
      moods,
    };
  });

  return {
    playlistTitle: `YouTube Playlist (${tracks.length})`,
    tracks,
    usedClientFallback: true,
  };
}

/**
 * Fetches one or multiple YouTube / YouTube Music playlists, deduplicates video IDs across all
 * playlists, and seamlessly works on both full-stack servers and static hosting domains.
 */
export async function fetchMultiplePlaylistsWithFallback(
  playlistIds: string[],
  options: PlaylistFetchOptions = {},
): Promise<MultiPlaylistFetchResult> {
  const uniquePlaylistIds = Array.from(new Set(playlistIds.filter(Boolean)));
  const mergedTracks: TrackItem[] = [];
  const seenVideoIds = new Set<string>();
  const playlistTitles: string[] = [];
  const failedPlaylists: Array<{ playlistId: string; reason: string }> = [];
  let usedClientFallback = false;

  for (let i = 0; i < uniquePlaylistIds.length; i += 1) {
    const pid = uniquePlaylistIds[i];
    const prefix =
      uniquePlaylistIds.length > 1
        ? `Playlist ${i + 1}/${uniquePlaylistIds.length}: `
        : '';
    options.onProgress?.(`${prefix}Fetching playlist...`);

    try {
      const res = await fetchSinglePlaylist(pid, {
        ...options,
        onProgress: (msg) => options.onProgress?.(`${prefix}${msg}`),
      });
      if (res.usedClientFallback) usedClientFallback = true;
      playlistTitles.push(res.playlistTitle);
      for (const track of res.tracks) {
        if (!seenVideoIds.has(track.videoId)) {
          seenVideoIds.add(track.videoId);
          mergedTracks.push(track);
        }
      }
    } catch (err) {
      failedPlaylists.push({
        playlistId: pid,
        reason: err instanceof Error ? err.message : 'Failed to load playlist.',
      });
    }
  }

  return {
    tracks: mergedTracks,
    playlistTitles,
    failedPlaylists,
    usedClientFallback,
  };
}
