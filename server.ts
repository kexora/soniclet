import 'dotenv/config';
import express from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocket, WebSocketServer } from 'ws';
import {
  buildAdminSessionCookie,
  getMissingAdminEnvVars,
  githubDeleteFile,
  githubWriteJsonFile,
  isAdminAuthConfigured,
  isGithubSyncConfigured,
  isValidGithubRepo,
  requireAuthenticatedAdmin,
  resolveAdminEnv,
  signAdminSessionToken,
  verifyAdminCredentials,
  verifyAdminRequestTokens,
} from './functions/_lib/adminCore.ts';
import {
  applyCatalogMutation,
  loadFullCatalogFromAdapter,
  type CatalogMutationAction,
  type CatalogStorageAdapter,
} from './functions/_lib/catalogMutations.ts';
import type { CloudflareEnv } from './functions/_lib/types.ts';
import {
  fetchYouTubeOembedBatch,
  resolveYouTubePlaylist,
} from './functions/_lib/youtubeFetcher.ts';
import { isPresenceThemeId, PresenceManager } from './src/server/presenceManager.ts';
import { normalizeCatalogThemes } from './src/songs/index.ts';
import type { CatalogThemeEntry, CompactCatalogSong } from './src/types/catalog.ts';
import type { MoodTag, ThemeId, ThemePlaylistOverride, ThemePlaylistSlot } from './src/types/radio.ts';
import { slugifyThemeId } from './src/utils/catalogEngine.ts';
import { extractPlaylistId } from './src/utils/playlistParser.ts';
import {
  generateSitemapXml,
  type ThemeSitemapEntry,
} from './src/utils/sitemapGenerator.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT ?? 3000);
const DATA_DIR = path.join(__dirname, 'data');
const PAGES_DATA_DIR = path.join(DATA_DIR, 'pages');
const CONFIG_FILE = path.join(DATA_DIR, 'playlists.json');
const PUBLIC_CATALOG_DIR = path.join(__dirname, 'public', 'catalog');
const PUBLIC_THEMES_FILE = path.join(PUBLIC_CATALOG_DIR, 'themes.json');
const PUBLIC_SONGS_DIR = path.join(PUBLIC_CATALOG_DIR, 'songs');

const BUILTIN_THEME_IDS: ThemeId[] = [
  'salon-and-chill',
  'bus-and-safar',
  'truck-and-highway',
  'shaadi-and-baraat',
  'party-and-dance',
  'heartbreak-and-dard',
  'pyaar-and-romance',
  '90s-and-purane-hits',
  'gym-and-josh',
  'desi-and-bhojpuri-tadka',
];

function getEnvConfig(): CloudflareEnv {
  return resolveAdminEnv();
}

function assertSafeCatalogSlug(rawSlug: string): string {
  const clean = slugifyThemeId(rawSlug);
  if (!clean || !/^[a-z0-9-]+$/.test(clean)) {
    throw new Error(`Invalid catalog slug: ${rawSlug}`);
  }
  return clean;
}

async function readLocalThemesFile(): Promise<CatalogThemeEntry[]> {
  try {
    const raw = await fs.readFile(PUBLIC_THEMES_FILE, 'utf8');
    return normalizeCatalogThemes(JSON.parse(raw));
  } catch {
    return [];
  }
}

async function getAllKnownThemeIds(): Promise<Set<string>> {
  const known = new Set<string>(BUILTIN_THEME_IDS);
  const catalogThemes = await readLocalThemesFile();
  for (const t of catalogThemes) {
    if (t.id) known.add(t.id);
    if (t.slug) known.add(t.slug);
  }
  return known;
}

async function isValidThemeId(id: string): Promise<boolean> {
  if (!id || !/^[a-z0-9-]+$/i.test(id)) return false;
  const known = await getAllKnownThemeIds();
  return known.has(id);
}

function createLocalAndGithubCatalogAdapter(env: CloudflareEnv): CatalogStorageAdapter {
  const githubReady = isGithubSyncConfigured(env);

  return {
    readThemes: readLocalThemesFile,

    writeThemes: async (themes, commitMessage) => {
      await fs.mkdir(PUBLIC_CATALOG_DIR, { recursive: true });
      await fs.writeFile(PUBLIC_THEMES_FILE, `${JSON.stringify(themes, null, 2)}\n`, 'utf8');
      if (githubReady) {
        await githubWriteJsonFile(env, 'public/catalog/themes.json', themes, commitMessage);
      }
    },

    readCategorySongs: async (slug) => {
      const safeSlug = assertSafeCatalogSlug(slug);
      try {
        const raw = await fs.readFile(path.join(PUBLIC_SONGS_DIR, `${safeSlug}.json`), 'utf8');
        const parsed = JSON.parse(raw) as unknown;
        return Array.isArray(parsed) ? (parsed as CompactCatalogSong[]) : [];
      } catch {
        return null;
      }
    },

    writeCategorySongs: async (slug, songs, commitMessage) => {
      const safeSlug = assertSafeCatalogSlug(slug);
      await fs.mkdir(PUBLIC_SONGS_DIR, { recursive: true });
      await fs.writeFile(
        path.join(PUBLIC_SONGS_DIR, `${safeSlug}.json`),
        `${JSON.stringify(songs, null, 2)}\n`,
        'utf8',
      );
      if (githubReady) {
        await githubWriteJsonFile(
          env,
          `public/catalog/songs/${safeSlug}.json`,
          songs,
          commitMessage,
        );
      }
    },

    deleteCategorySongs: async (slug, commitMessage) => {
      const safeSlug = assertSafeCatalogSlug(slug);
      try {
        await fs.unlink(path.join(PUBLIC_SONGS_DIR, `${safeSlug}.json`));
      } catch {
        // Ignore if file already absent locally
      }
      if (githubReady) {
        await githubDeleteFile(env, `public/catalog/songs/${safeSlug}.json`, commitMessage);
      }
    },
  };
}

function buildWebRequest(req: express.Request): Request {
  const protocol = req.protocol || 'http';
  const host = req.get('host') || `localhost:${PORT}`;
  const url = `${protocol}://${host}${req.originalUrl}`;
  const headers = new Headers();
  for (const [k, v] of Object.entries(req.headers)) {
    if (Array.isArray(v)) {
      headers.set(k, v.join(', '));
    } else if (typeof v === 'string') {
      headers.set(k, v);
    }
  }
  return new Request(url, { method: req.method, headers });
}

async function sendWebResponse(expressRes: express.Response, webRes: Response): Promise<void> {
  expressRes.status(webRes.status);
  webRes.headers.forEach((value, key) => {
    expressRes.setHeader(key, value);
  });
  const text = await webRes.text();
  expressRes.send(text);
}

interface PagePlaylistFileData {
  themeId: ThemeId;
  slots: Record<string, ThemePlaylistSlot>;
  updatedAt?: string;
}

async function readPagePlaylistConfig(themeId: ThemeId): Promise<PagePlaylistFileData> {
  const safeId = assertSafeCatalogSlug(themeId);
  const filePath = path.join(PAGES_DATA_DIR, `${safeId}.json`);
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    const parsed = JSON.parse(raw) as Partial<PagePlaylistFileData>;
    return {
      themeId: safeId,
      slots: parsed.slots && typeof parsed.slots === 'object' ? parsed.slots : {},
      updatedAt: parsed.updatedAt,
    };
  } catch {
    try {
      const legacyRaw = await fs.readFile(CONFIG_FILE, 'utf8');
      const legacy = JSON.parse(legacyRaw) as Partial<Record<ThemeId, ThemePlaylistOverride>>;
      const entry = legacy[safeId];
      if (entry && Array.isArray(entry.tracks) && entry.tracks.length > 0) {
        return {
          themeId: safeId,
          slots: entry.slots ?? {
            'all::all': {
              slotKey: 'all::all',
              themeId: safeId,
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
    return { themeId: safeId, slots: {} };
  }
}

async function writePagePlaylistConfig(data: PagePlaylistFileData): Promise<void> {
  const safeId = assertSafeCatalogSlug(data.themeId);
  await fs.mkdir(PAGES_DATA_DIR, { recursive: true });
  const filePath = path.join(PAGES_DATA_DIR, `${safeId}.json`);
  await fs.writeFile(filePath, JSON.stringify({ ...data, themeId: safeId }, null, 2), 'utf8');
}

async function readAllPagePlaylistConfigs(): Promise<Partial<Record<ThemeId, PagePlaylistFileData>>> {
  const result: Partial<Record<ThemeId, PagePlaylistFileData>> = {};
  const ids = Array.from(await getAllKnownThemeIds());
  await Promise.all(
    ids.map(async (themeId) => {
      try {
        const cfg = await readPagePlaylistConfig(themeId);
        if (Object.keys(cfg.slots).length > 0) {
          result[themeId] = cfg;
        }
      } catch {
        // Ignore invalid theme IDs
      }
    }),
  );
  return result;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  // Ensure live catalog JSONs reflect Admin updates immediately in dev & server preview
  app.use(
    '/catalog',
    express.static(PUBLIC_CATALOG_DIR, {
      setHeaders: (res) => {
        res.setHeader('Cache-Control', 'no-store');
      },
    }),
  );
  app.use('/catalog', (_req, res) => {
    res.status(404).json({ error: 'Catalog file not found.' });
  });

  // In dev mode, neutralize any previously installed PWA/dev Service Worker so browsers never serve stale HTML/JS
  if (process.env.NODE_ENV !== 'production') {
    const cleanupSwHandler = (_req: express.Request, res: express.Response) => {
      res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      res.send(
        [
          "self.addEventListener('install', () => self.skipWaiting());",
          "self.addEventListener('activate', (event) => {",
          '  event.waitUntil((async () => {',
          '    const keys = await caches.keys();',
          '    await Promise.all(keys.map((k) => caches.delete(k)));',
          '    await self.registration.unregister();',
          "    const windowClients = await self.clients.matchAll({ type: 'window' });",
          '    for (const client of windowClients) {',
          '      if (client && typeof client.navigate === "function") {',
          '        client.navigate(client.url).catch(() => {});',
          '      }',
          '    }',
          '  })());',
          '});',
        ].join('\n'),
      );
    };
    app.get('/dev-sw.js', cleanupSwHandler);
    app.get('/sw.js', cleanupSwHandler);
  }

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      runtime: 'node-express',
      hasPresenceWs: true,
      hasYouTubeApiKey: Boolean(process.env.YOUTUBE_API_KEY?.trim()),
    });
  });

  // Admin API (parity with Cloudflare Pages Functions under /functions/api/admin/*)
  app.get('/api/admin/status', (_req, res) => {
    const env = getEnvConfig();
    const githubReady = isGithubSyncConfigured(env);
    const repo = isValidGithubRepo(env.GITHUB_REPO) ? (env.GITHUB_REPO ?? '').trim() : null;
    const branch = (env.GITHUB_BRANCH ?? 'main').trim() || 'main';
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      authConfigured: isAdminAuthConfigured(env),
      githubConfigured: githubReady,
      youtubeApiConfigured: Boolean(env.YOUTUBE_API_KEY?.trim()),
      missing: getMissingAdminEnvVars(env),
      repo,
      branch,
      storageMode: githubReady ? 'local-and-github' : 'local-disk',
    });
  });

  app.post('/api/admin/login', async (req, res) => {
    const env = getEnvConfig();
    const body = (req.body ?? {}) as { adminId?: unknown; password?: unknown };
    const adminId = typeof body.adminId === 'string' ? body.adminId : '';
    const password = typeof body.password === 'string' ? body.password : '';

    const check = await verifyAdminCredentials(env, adminId, password);
    if (!check.ok || !check.adminId) {
      res.status(check.status).json({
        error: check.error ?? 'Authentication failed.',
        ...(check.missing && check.missing.length > 0 ? { missing: check.missing } : {}),
      });
      return;
    }

    const { token, expiresAt } = await signAdminSessionToken(env, check.adminId);
    const reqUrl = `${req.protocol || 'http'}://${req.get('host') || `localhost:${PORT}`}${req.originalUrl}`;
    const cookie = buildAdminSessionCookie(token, reqUrl, false);
    res.setHeader('Set-Cookie', cookie);
    res.setHeader('Cache-Control', 'no-store');
    res.json({ ok: true, token, adminId: check.adminId, expiresAt });
  });

  app.post('/api/admin/logout', (req, res) => {
    const reqUrl = `${req.protocol || 'http'}://${req.get('host') || `localhost:${PORT}`}${req.originalUrl}`;
    const clearCookie = buildAdminSessionCookie('', reqUrl, true);
    res.setHeader('Set-Cookie', clearCookie);
    res.setHeader('Cache-Control', 'no-store');
    res.json({ ok: true });
  });

  app.get('/api/admin/session', async (req, res) => {
    const env = getEnvConfig();
    const configured = isAdminAuthConfigured(env);
    const githubReady = isGithubSyncConfigured(env);
    const repo = isValidGithubRepo(env.GITHUB_REPO) ? (env.GITHUB_REPO ?? '').trim() : null;
    const branch = (env.GITHUB_BRANCH ?? 'main').trim() || 'main';
    const storageMode = githubReady ? 'local-and-github' : 'local-disk';
    const missing = getMissingAdminEnvVars(env);
    res.setHeader('Cache-Control', 'no-store');

    if (!configured) {
      res.json({
        configured: false,
        authenticated: false,
        missing,
        adminId: '',
        expiresAt: 0,
        githubConfigured: githubReady,
        repo,
        branch,
        storageMode,
      });
      return;
    }

    const check = await verifyAdminRequestTokens(buildWebRequest(req), env);
    if (!check.valid || !check.adminId || !check.expiresAt) {
      res.json({
        configured: true,
        authenticated: false,
        missing,
        adminId: '',
        expiresAt: 0,
        githubConfigured: githubReady,
        repo,
        branch,
        storageMode,
      });
      return;
    }

    res.json({
      configured: true,
      authenticated: true,
      missing,
      adminId: check.adminId,
      expiresAt: check.expiresAt,
      githubConfigured: githubReady,
      repo,
      branch,
      storageMode,
    });
  });

  app.get('/api/admin/catalog', async (req, res) => {
    const env = getEnvConfig();
    const auth = await requireAuthenticatedAdmin(buildWebRequest(req), env);
    if (!auth.ok) {
      await sendWebResponse(res, auth.response);
      return;
    }
    try {
      const adapter = createLocalAndGithubCatalogAdapter(env);
      const snapshot = await loadFullCatalogFromAdapter(adapter);
      const githubReady = isGithubSyncConfigured(env);
      const repo = isValidGithubRepo(env.GITHUB_REPO) ? (env.GITHUB_REPO ?? '').trim() : null;
      const branch = (env.GITHUB_BRANCH ?? 'main').trim() || 'main';
      res.setHeader('Cache-Control', 'no-store');
      res.json({
        ...snapshot,
        githubConfigured: githubReady,
        repo,
        branch,
        storageMode: githubReady ? 'local-and-github' : 'local-disk',
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load catalog.';
      res.status(500).json({ error: message });
    }
  });

  const handleExpressCatalogMutation = async (
    req: express.Request,
    res: express.Response,
    overrideBody?: CatalogMutationAction,
  ) => {
    const env = getEnvConfig();
    const auth = await requireAuthenticatedAdmin(buildWebRequest(req), env);
    if (!auth.ok) {
      await sendWebResponse(res, auth.response);
      return;
    }
    const body = overrideBody ?? (req.body as CatalogMutationAction);
    if (!body || typeof body !== 'object' || !('action' in body)) {
      res.status(400).json({ error: 'Missing catalog mutation action.' });
      return;
    }
    try {
      const adapter = createLocalAndGithubCatalogAdapter(env);
      const result = await applyCatalogMutation(adapter, body);
      const githubReady = isGithubSyncConfigured(env);
      const repo = isValidGithubRepo(env.GITHUB_REPO) ? (env.GITHUB_REPO ?? '').trim() : null;
      const branch = (env.GITHUB_BRANCH ?? 'main').trim() || 'main';
      res.setHeader('Cache-Control', 'no-store');
      res.json({
        ...result,
        githubConfigured: githubReady,
        repo,
        branch,
        storageMode: githubReady ? 'local-and-github' : 'local-disk',
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Catalog mutation failed.';
      res.status(400).json({ error: message });
    }
  };

  app.post('/api/admin/catalog', (req, res) => void handleExpressCatalogMutation(req, res));
  app.put('/api/admin/catalog', (req, res) => void handleExpressCatalogMutation(req, res));
  app.delete('/api/admin/catalog', (req, res) => {
    const themeId = typeof req.query.themeId === 'string' ? req.query.themeId.trim() : '';
    const videoId = typeof req.query.videoId === 'string' ? req.query.videoId.trim() : '';
    if (themeId && videoId) {
      void handleExpressCatalogMutation(req, res, { action: 'delete-song', themeId, videoId });
      return;
    }
    if (themeId) {
      void handleExpressCatalogMutation(req, res, { action: 'delete-theme', themeId });
      return;
    }
    void handleExpressCatalogMutation(req, res);
  });
  app.post('/api/admin/sync', (req, res) => {
    const body =
      req.body && typeof req.body === 'object' && 'action' in req.body
        ? (req.body as CatalogMutationAction)
        : ({ action: 'sync-defaults' } as CatalogMutationAction);
    void handleExpressCatalogMutation(req, res, body);
  });

  app.get('/api/playlist', async (req, res) => {
    const rawInput = String(req.query.urlOrId ?? '');
    const explicitLanguage = req.query.language ? String(req.query.language) : undefined;
    const rawMood = req.query.mood ? String(req.query.mood) : undefined;
    const explicitMood = rawMood && rawMood !== 'all' ? (rawMood as MoodTag) : undefined;
    const playlistId = extractPlaylistId(rawInput);

    if (!playlistId) {
      res.status(400).json({
        error:
          'Invalid YouTube or YT Music playlist link. Paste a URL containing ?list=... or a valid playlist ID.',
      });
      return;
    }

    try {
      const result = await resolveYouTubePlaylist(
        playlistId,
        process.env.YOUTUBE_API_KEY,
        explicitLanguage,
        explicitMood,
      );
      res.json(result);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch playlist.';
      res.status(422).json({ error: message, playlistId });
    }
  });

  app.post('/api/youtube/oembed-batch', async (req, res) => {
    const body = req.body as { videoIds?: unknown };
    const rawIds = Array.isArray(body?.videoIds) ? body.videoIds : [];
    const items = await fetchYouTubeOembedBatch(rawIds);
    res.json({ items });
  });

  // Per-page playlist configuration (all themes + separate Language x Mood slots)
  app.get('/api/pages/playlists', async (_req, res) => {
    const pages = await readAllPagePlaylistConfigs();
    res.json({ pages });
  });

  app.get('/api/pages/:themeId/playlists', async (req, res) => {
    const { themeId } = req.params;
    if (!(await isValidThemeId(themeId))) {
      res.status(404).json({ error: 'Unknown theme page.' });
      return;
    }
    const pageConfig = await readPagePlaylistConfig(themeId);
    res.json(pageConfig);
  });

  app.post('/api/pages/:themeId/playlists', async (req, res) => {
    const { themeId } = req.params;
    if (!(await isValidThemeId(themeId))) {
      res.status(404).json({ error: 'Unknown theme page.' });
      return;
    }

    const body = req.body as Partial<ThemePlaylistSlot>;
    if (!body?.playlistId || !Array.isArray(body.tracks) || body.tracks.length === 0) {
      res.status(400).json({ error: 'playlistId and non-empty tracks array are required.' });
      return;
    }

    const language = body.language?.trim() || 'all';
    const mood = body.mood || 'all';
    const slotKey = body.slotKey || `${language}::${mood}`;

    const pageConfig = await readPagePlaylistConfig(themeId);
    const savedSlot: ThemePlaylistSlot = {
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
    if (!(await isValidThemeId(themeId))) {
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

  // Automatically generated XML sitemap backed by public/catalog/themes.json
  app.get('/sitemap.xml', async (_req, res) => {
    try {
      const themesRaw = await fs.readFile(PUBLIC_THEMES_FILE, 'utf8');
      const themes = JSON.parse(themesRaw) as ThemeSitemapEntry[];
      const songsCountBySlug: Record<string, number> = {};
      await Promise.all(
        themes.map(async (theme) => {
          const slug = (theme.slug || theme.id || '').trim().toLowerCase();
          if (!slug || !/^[a-z0-9-]+$/.test(slug)) return;
          try {
            const raw = await fs.readFile(path.join(PUBLIC_SONGS_DIR, `${slug}.json`), 'utf8');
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

  wss.on('connection', async (socket: PresenceSocket, req) => {
    const clientId = crypto.randomUUID();
    socket.clientId = clientId;
    socket.isAlive = true;

    const dynamicIds = await getAllKnownThemeIds().catch(() => undefined);

    try {
      const reqUrl = new URL(req.url ?? '/ws/presence', `http://${req.headers.host ?? 'localhost'}`);
      const initialTheme = reqUrl.searchParams.get('theme');
      if (isPresenceThemeId(initialTheme, dynamicIds)) {
        presence.join(clientId, initialTheme);
      }
    } catch {
      // Ignore malformed query string
    }

    broadcastPresence();

    socket.on('pong', () => {
      socket.isAlive = true;
    });

    socket.on('message', async (raw) => {
      try {
        const msg = JSON.parse(String(raw)) as { type?: string; themeId?: string };
        const latestIds = await getAllKnownThemeIds().catch(() => undefined);
        if (msg.type === 'presence:join' && isPresenceThemeId(msg.themeId, latestIds)) {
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
    console.log(`Soniclet server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
