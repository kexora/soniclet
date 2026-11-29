import 'dotenv/config';
import express from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocket, WebSocketServer } from 'ws';
import { isPresenceThemeId, PresenceManager } from './src/server/presenceManager.ts';
import {
  extractPlaylistId,
  extractYtInitialDataTracks,
  formatDurationSeconds,
  inferTrackLanguage,
  inferTrackMoods,
  parseIsoDurationToSeconds,
  parseYouTubeRssFeed,
} from './src/utils/playlistParser.ts';
import {
  generateSitemapXml,
  type ThemeSitemapEntry,
} from './src/utils/sitemapGenerator.ts';
import type { ThemeId, ThemePlaylistOverride, TrackItem } from './src/types/radio.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT ?? 3000);
const DATA_DIR = path.join(__dirname, 'data');
const PAGES_DATA_DIR = path.join(DATA_DIR, 'pages');
const CONFIG_FILE = path.join(DATA_DIR, 'playlists.json');

const VALID_THEME_IDS: ThemeId[] = [
  'deluxe-salon',
  'bus-driver',
  'bhojpuri-bangers',
  'bartan-time',
  'raju-mistri',
  'papa-ke-gaane',
  'corporate-majdoor',
];

function isValidThemeId(id: string): id is ThemeId {
  return VALID_THEME_IDS.includes(id as ThemeId);
}

interface PagePlaylistFileData {
  themeId: ThemeId;
  slots: Record<string, import('./src/types/radio.ts').ThemePlaylistSlot>;
  updatedAt?: string;
}

async function readPagePlaylistConfig(themeId: ThemeId): Promise<PagePlaylistFileData> {
  const filePath = path.join(PAGES_DATA_DIR, `${themeId}.json`);
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    const parsed = JSON.parse(raw) as Partial<PagePlaylistFileData>;
    return {
      themeId,
      slots: parsed.slots && typeof parsed.slots === 'object' ? parsed.slots : {},
      updatedAt: parsed.updatedAt,
    };
  } catch {
    // Fallback migrate legacy single-file config if present
    try {
      const legacyRaw = await fs.readFile(CONFIG_FILE, 'utf8');
      const legacy = JSON.parse(legacyRaw) as Partial<Record<ThemeId, ThemePlaylistOverride>>;
      const entry = legacy[themeId];
      if (entry && Array.isArray(entry.tracks) && entry.tracks.length > 0) {
        return {
          themeId,
          slots: entry.slots ?? {
            'all::all': {
              slotKey: 'all::all',
              themeId,
              language: 'all',
              mood: 'all',
              playlistUrl: entry.playlistUrl,
              playlistId: entry.playlistId,
              playlistTitle: entry.playlistTitle,
              tracks: entry.tracks,
              lastSyncedAt: entry.lastSyncedAt,
              source: entry.source,
            },
          },
          updatedAt: entry.lastSyncedAt,
        };
      }
    } catch {
      // No legacy config
    }
    return { themeId, slots: {} };
  }
}

async function writePagePlaylistConfig(data: PagePlaylistFileData): Promise<void> {
  await fs.mkdir(PAGES_DATA_DIR, { recursive: true });
  const filePath = path.join(PAGES_DATA_DIR, `${data.themeId}.json`);
  await fs.writeFile(filePath, JSON.stringify(data, null, 2), 'utf8');
}

async function readAllPagePlaylistConfigs(): Promise<Partial<Record<ThemeId, PagePlaylistFileData>>> {
  const result: Partial<Record<ThemeId, PagePlaylistFileData>> = {};
  await Promise.all(
    VALID_THEME_IDS.map(async (themeId) => {
      const cfg = await readPagePlaylistConfig(themeId);
      if (Object.keys(cfg.slots).length > 0) {
        result[themeId] = cfg;
      }
    }),
  );
  return result;
}

const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36';

async function fetchWithTimeout(url: string, timeoutMs = 8000): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': USER_AGENT,
        'Accept-Language': 'en-US,en;q=0.9',
      },
    });
  } finally {
    clearTimeout(timer);
  }
}

async function fetchFromYouTubeDataApi(
  playlistId: string,
  apiKey: string,
  explicitLanguage?: string,
  explicitMood?: import('./src/types/radio.ts').MoodTag,
): Promise<{ playlistTitle: string | null; tracks: TrackItem[] } | null> {
  const playlistMetaUrl = `https://www.googleapis.com/youtube/v3/playlists?part=snippet&id=${encodeURIComponent(
    playlistId,
  )}&key=${encodeURIComponent(apiKey)}`;
  const itemsUrl = `https://www.googleapis.com/youtube/v3/playlistItems?part=snippet,contentDetails&maxResults=50&playlistId=${encodeURIComponent(
    playlistId,
  )}&key=${encodeURIComponent(apiKey)}`;

  const [metaRes, itemsRes] = await Promise.all([
    fetchWithTimeout(playlistMetaUrl),
    fetchWithTimeout(itemsUrl),
  ]);

  if (!itemsRes.ok) {
    return null;
  }

  const metaJson = metaRes.ok
    ? ((await metaRes.json()) as { items?: Array<{ snippet?: { title?: string } }> })
    : { items: [] };
  const itemsJson = (await itemsRes.json()) as {
    items?: Array<{
      snippet?: {
        title?: string;
        videoOwnerChannelTitle?: string;
        thumbnails?: { high?: { url?: string }; medium?: { url?: string } };
      };
      contentDetails?: { videoId?: string };
    }>;
  };

  const rawItems = (itemsJson.items ?? []).filter(
    (it) => it.contentDetails?.videoId && it.snippet?.title !== 'Private video' && it.snippet?.title !== 'Deleted video',
  );
  if (rawItems.length === 0) return null;

  const videoIds = rawItems
    .map((it) => it.contentDetails?.videoId)
    .filter((id): id is string => Boolean(id))
    .slice(0, 50);

  const durationMap = new Map<string, number>();
  if (videoIds.length > 0) {
    const videosUrl = `https://www.googleapis.com/youtube/v3/videos?part=contentDetails&id=${encodeURIComponent(
      videoIds.join(','),
    )}&key=${encodeURIComponent(apiKey)}`;
    const vidRes = await fetchWithTimeout(videosUrl);
    if (vidRes.ok) {
      const vidJson = (await vidRes.json()) as {
        items?: Array<{ id?: string; contentDetails?: { duration?: string } }>;
      };
      for (const v of vidJson.items ?? []) {
        if (v.id && v.contentDetails?.duration) {
          durationMap.set(v.id, parseIsoDurationToSeconds(v.contentDetails.duration));
        }
      }
    }
  }

  const tracks: TrackItem[] = rawItems.map((it, idx) => {
    const vid = it.contentDetails?.videoId ?? '';
    const durSec = durationMap.get(vid) || 225;
    const title = it.snippet?.title ?? `Track ${idx + 1}`;
    const artist = (it.snippet?.videoOwnerChannelTitle ?? 'YouTube Music').replace(/ - Topic$/, '');
    const inferredMoods = inferTrackMoods(title, artist);
    return {
      id: `api-${vid}-${idx}`,
      videoId: vid,
      title,
      artist,
      durationSec: durSec,
      durationLabel: formatDurationSeconds(durSec),
      thumbnail: it.snippet?.thumbnails?.high?.url ?? it.snippet?.thumbnails?.medium?.url,
      language: inferTrackLanguage(title, artist, explicitLanguage),
      moods: explicitMood
        ? Array.from(new Set([explicitMood, ...inferredMoods]))
        : inferredMoods,
    };
  });

  return {
    playlistTitle: metaJson.items?.[0]?.snippet?.title ?? null,
    tracks,
  };
}

async function resolveYouTubePlaylist(
  playlistId: string,
  explicitLanguage?: string,
  explicitMood?: import('./src/types/radio.ts').MoodTag,
): Promise<{
  playlistId: string;
  playlistTitle: string | null;
  source: 'youtube-api-v3' | 'yt-html' | 'yt-rss';
  tracks: TrackItem[];
}> {
  const apiKey = process.env.YOUTUBE_API_KEY?.trim();
  if (apiKey) {
    try {
      const apiResult = await fetchFromYouTubeDataApi(
        playlistId,
        apiKey,
        explicitLanguage,
        explicitMood,
      );
      if (apiResult && apiResult.tracks.length > 0) {
        return {
          playlistId,
          playlistTitle: apiResult.playlistTitle,
          source: 'youtube-api-v3',
          tracks: apiResult.tracks,
        };
      }
    } catch {
      // Fall through to HTML/RSS parser
    }
  }

  // Fallback 1: Direct YouTube playlist page ytInitialData extraction
  try {
    const htmlRes = await fetchWithTimeout(
      `https://www.youtube.com/playlist?list=${encodeURIComponent(playlistId)}`,
      8500,
    );
    if (htmlRes.ok) {
      const html = await htmlRes.text();
      const parsed = extractYtInitialDataTracks(html, explicitLanguage, explicitMood);
      if (parsed.tracks.length > 0) {
        return {
          playlistId,
          playlistTitle: parsed.playlistTitle,
          source: 'yt-html',
          tracks: parsed.tracks,
        };
      }
    }
  } catch {
    // Fall through to RSS
  }

  // Fallback 2: YouTube RSS feed (supports standard PL... playlists cleanly)
  const rssRes = await fetchWithTimeout(
    `https://www.youtube.com/feeds/videos.xml?playlist_id=${encodeURIComponent(playlistId)}`,
    7000,
  );
  if (rssRes.ok) {
    const xml = await rssRes.text();
    const parsed = parseYouTubeRssFeed(xml, explicitLanguage, explicitMood);
    if (parsed.tracks.length > 0) {
      return {
        playlistId,
        playlistTitle: parsed.playlistTitle,
        source: 'yt-rss',
        tracks: parsed.tracks,
      };
    }
  }

  throw new Error(
    'Could not fetch tracks from this playlist. Make sure the YT Music playlist is Public or Unlisted (not Private), or configure YOUTUBE_API_KEY.',
  );
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      hasYouTubeApiKey: Boolean(process.env.YOUTUBE_API_KEY?.trim()),
    });
  });

  app.get('/api/playlist', async (req, res) => {
    const rawInput = String(req.query.urlOrId ?? '');
    const explicitLanguage = req.query.language ? String(req.query.language) : undefined;
    const rawMood = req.query.mood ? String(req.query.mood) : undefined;
    const explicitMood =
      rawMood && rawMood !== 'all'
        ? (rawMood as import('./src/types/radio.ts').MoodTag)
        : undefined;
    const playlistId = extractPlaylistId(rawInput);

    if (!playlistId) {
      res.status(400).json({
        error:
          'Invalid YouTube or YT Music playlist link. Paste a URL containing ?list=... or a valid playlist ID.',
      });
      return;
    }

    try {
      const result = await resolveYouTubePlaylist(playlistId, explicitLanguage, explicitMood);
      res.json(result);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch playlist.';
      res.status(422).json({ error: message, playlistId });
    }
  });

  app.post('/api/youtube/oembed-batch', async (req, res) => {
    const body = req.body as { videoIds?: unknown };
    const rawIds = Array.isArray(body?.videoIds) ? body.videoIds : [];
    const uniqueIds = Array.from(
      new Set(
        rawIds
          .map((id) => String(id ?? '').trim())
          .filter((id) => /^[a-zA-Z0-9_-]{6,32}$/.test(id)),
      ),
    ).slice(0, 40);

    if (uniqueIds.length === 0) {
      res.json({ items: {} });
      return;
    }

    const items: Record<string, { title: string; artist: string; thumbnail: string }> = {};
    const concurrency = 6;
    for (let i = 0; i < uniqueIds.length; i += concurrency) {
      const batch = uniqueIds.slice(i, i + concurrency);
      await Promise.all(
        batch.map(async (videoId) => {
          try {
            const url = `https://www.youtube.com/oembed?url=${encodeURIComponent(
              `https://www.youtube.com/watch?v=${videoId}`,
            )}&format=json`;
            const oRes = await fetchWithTimeout(url, 4500);
            if (!oRes.ok) return;
            const data = (await oRes.json()) as {
              title?: string;
              author_name?: string;
              thumbnail_url?: string;
            };
            if (data.title) {
              items[videoId] = {
                title: data.title.trim(),
                artist: (data.author_name ?? 'YouTube Music').replace(/ - Topic$/, '').trim(),
                thumbnail: data.thumbnail_url || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
              };
            }
          } catch {
            // Skip unreachable oEmbed entry gracefully
          }
        }),
      );
    }

    res.json({ items });
  });

  // Per-page playlist configuration (all themes + separate Language x Mood slots)
  app.get('/api/pages/playlists', async (_req, res) => {
    const pages = await readAllPagePlaylistConfigs();
    res.json({ pages });
  });

  app.get('/api/pages/:themeId/playlists', async (req, res) => {
    const { themeId } = req.params;
    if (!isValidThemeId(themeId)) {
      res.status(404).json({ error: 'Unknown theme page.' });
      return;
    }
    const pageConfig = await readPagePlaylistConfig(themeId);
    res.json(pageConfig);
  });

  app.post('/api/pages/:themeId/playlists', async (req, res) => {
    const { themeId } = req.params;
    if (!isValidThemeId(themeId)) {
      res.status(404).json({ error: 'Unknown theme page.' });
      return;
    }

    const body = req.body as Partial<import('./src/types/radio.ts').ThemePlaylistSlot>;
    if (!body?.playlistId || !Array.isArray(body.tracks) || body.tracks.length === 0) {
      res.status(400).json({ error: 'playlistId and non-empty tracks array are required.' });
      return;
    }

    const language = body.language?.trim() || 'all';
    const mood = body.mood || 'all';
    const slotKey = body.slotKey || `${language}::${mood}`;

    const pageConfig = await readPagePlaylistConfig(themeId);
    const savedSlot: import('./src/types/radio.ts').ThemePlaylistSlot = {
      slotKey,
      themeId,
      language,
      mood,
      playlistUrl:
        body.playlistUrl ?? `https://music.youtube.com/playlist?list=${body.playlistId}`,
      playlistId: body.playlistId,
      playlistTitle: body.playlistTitle,
      tracks: body.tracks,
      lastSyncedAt: new Date().toISOString(),
      source: body.source ?? 'yt-html',
    };

    pageConfig.slots[slotKey] = savedSlot;
    pageConfig.updatedAt = savedSlot.lastSyncedAt;
    await writePagePlaylistConfig(pageConfig);

    res.json({ ok: true, pageConfig, slot: savedSlot });
  });

  app.delete('/api/pages/:themeId/playlists', async (req, res) => {
    const { themeId } = req.params;
    if (!isValidThemeId(themeId)) {
      res.status(404).json({ error: 'Unknown theme page.' });
      return;
    }
    const slotKey = req.query.slotKey ? String(req.query.slotKey) : null;
    const pageConfig = await readPagePlaylistConfig(themeId);

    if (slotKey) {
      delete pageConfig.slots[slotKey];
      pageConfig.updatedAt = new Date().toISOString();
      await writePagePlaylistConfig(pageConfig);
      res.json({ ok: true, pageConfig });
      return;
    }

    const cleared: PagePlaylistFileData = { themeId, slots: {} };
    await writePagePlaylistConfig(cleared);
    res.json({ ok: true, pageConfig: cleared });
  });

  // Backwards-compatible summary endpoint
  app.get('/api/playlists/config', async (_req, res) => {
    const pages = await readAllPagePlaylistConfigs();
    const configs: Partial<Record<ThemeId, ThemePlaylistOverride>> = {};
    for (const [id, page] of Object.entries(pages)) {
      if (!page) continue;
      const slots = Object.values(page.slots);
      if (slots.length === 0) continue;
      configs[id as ThemeId] = {
        themeId: id as ThemeId,
        playlistUrl: slots[0].playlistUrl,
        playlistId: slots[0].playlistId,
        playlistTitle: slots[0].playlistTitle,
        tracks: slots.flatMap((s) => s.tracks),
        lastSyncedAt: page.updatedAt,
        source: slots[0].source,
        slots: page.slots,
      };
    }
    res.json({ configs });
  });

  const presence = new PresenceManager();

  app.get('/api/presence', (_req, res) => {
    res.json(presence.getSnapshot());
  });

  // Automatically generated XML sitemap backed by src/songs/themes.json
  app.get('/sitemap.xml', async (_req, res) => {
    try {
      const themesRaw = await fs.readFile(path.join(__dirname, 'src/songs/themes.json'), 'utf8');
      const themes = JSON.parse(themesRaw) as ThemeSitemapEntry[];
      const songsCountBySlug: Record<string, number> = {};
      await Promise.all(
        themes.map(async (theme) => {
          const slug = (theme.slug || theme.id || '').trim().toLowerCase();
          if (!slug) return;
          try {
            const raw = await fs.readFile(
              path.join(__dirname, 'src/songs', slug, 'songs.json'),
              'utf8',
            );
            const list = JSON.parse(raw);
            songsCountBySlug[slug] = Array.isArray(list) ? list.length : 0;
          } catch {
            songsCountBySlug[slug] = 0;
          }
        }),
      );
      const xml = generateSitemapXml(themes, { songsCountBySlug });
      res.setHeader('Content-Type', 'application/xml; charset=utf-8');
      res.send(xml);
    } catch {
      res.status(500).send('Unable to generate sitemap.xml');
    }
  });

  const server = http.createServer(app);

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const hmrDisabled = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: hmrDisabled ? false : { server },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const wss = new WebSocketServer({ noServer: true });

  interface PresenceSocket extends WebSocket {
    clientId?: string;
    isAlive?: boolean;
  }

  const broadcastPresence = () => {
    const payload = JSON.stringify({
      type: 'presence:sync',
      ...presence.getSnapshot(),
    });
    for (const client of wss.clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(payload);
      }
    }
  };

  wss.on('connection', (socket: PresenceSocket, req) => {
    const clientId = crypto.randomUUID();
    socket.clientId = clientId;
    socket.isAlive = true;

    try {
      const reqUrl = new URL(req.url ?? '/ws/presence', `http://${req.headers.host ?? 'localhost'}`);
      const initialTheme = reqUrl.searchParams.get('theme');
      if (isPresenceThemeId(initialTheme)) {
        presence.join(clientId, initialTheme);
      }
    } catch {
      // Ignore malformed query string
    }

    // Broadcast updated counts to all clients (including the newly connected client)
    broadcastPresence();

    socket.on('pong', () => {
      socket.isAlive = true;
    });

    socket.on('message', (raw) => {
      try {
        const msg = JSON.parse(String(raw)) as { type?: string; themeId?: string };
        if (msg.type === 'presence:join' && isPresenceThemeId(msg.themeId)) {
          const changed = presence.join(clientId, msg.themeId);
          if (changed) {
            broadcastPresence();
          } else if (socket.readyState === WebSocket.OPEN) {
            socket.send(
              JSON.stringify({
                type: 'presence:sync',
                ...presence.getSnapshot(),
              }),
            );
          }
        }
      } catch {
        // Ignore malformed client messages
      }
    });

    socket.on('close', () => {
      if (presence.leave(clientId)) {
        broadcastPresence();
      }
    });
  });

  const heartbeatInterval = setInterval(() => {
    for (const rawClient of wss.clients) {
      const client = rawClient as PresenceSocket;
      if (client.isAlive === false) {
        client.terminate();
        continue;
      }
      client.isAlive = false;
      client.ping();
    }
  }, 25_000);

  wss.on('close', () => {
    clearInterval(heartbeatInterval);
  });

  server.on('upgrade', (req, socket, head) => {
    try {
      const reqUrl = new URL(req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`);
      if (reqUrl.pathname === '/ws/presence') {
        wss.handleUpgrade(req, socket, head, (ws) => {
          wss.emit('connection', ws, req);
        });
      }
    } catch {
      // Let non-presence upgrades pass through untouched
    }
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Desi Radio server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
