import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import test from 'node:test';
import type { CatalogThemeEntry, CompactCatalogSong } from '../../src/types/catalog';
import {
  isAdminAuthConfigured,
  isGithubSyncConfigured,
  signAdminSessionToken,
  verifyAdminCredentials,
  verifyAdminSessionToken,
} from './adminCore';
import { applyCatalogMutation, type CatalogStorageAdapter } from './catalogMutations';
import type { CloudflareEnv } from './types';

function makeMemoryAdapter(
  initialThemes: CatalogThemeEntry[] = [],
  initialSongs: Record<string, CompactCatalogSong[]> = {},
): {
  adapter: CatalogStorageAdapter;
  themesStore: () => CatalogThemeEntry[];
  songsStore: () => Record<string, CompactCatalogSong[]>;
} {
  let themes = [...initialThemes];
  const songsMap: Record<string, CompactCatalogSong[]> = { ...initialSongs };

  const adapter: CatalogStorageAdapter = {
    readThemes: async () => themes,
    writeThemes: async (next) => {
      themes = [...next];
    },
    readCategorySongs: async (slug) => (slug in songsMap ? [...songsMap[slug]] : null),
    writeCategorySongs: async (slug, next) => {
      songsMap[slug] = [...next];
    },
    deleteCategorySongs: async (slug) => {
      delete songsMap[slug];
    },
  };

  return {
    adapter,
    themesStore: () => themes,
    songsStore: () => songsMap,
  };
}

test('admin credential verification handles unconfigured, invalid, plaintext, and sha256 hashes', async () => {
  const unconfigured: CloudflareEnv = {};
  assert.equal(isAdminAuthConfigured(unconfigured), false);
  const res503 = await verifyAdminCredentials(unconfigured, 'admin', 'pass');
  assert.equal(res503.ok, false);
  assert.equal(res503.status, 503);

  const plainEnv: CloudflareEnv = {
    ADMIN_ID: 'soniclet_boss',
    ADMIN_PASSWORD: 'SuperStrongPassword!2026',
    ADMIN_SESSION_SECRET: 'random-32-char-session-signing-secret',
  };
  assert.equal(isAdminAuthConfigured(plainEnv), true);
  assert.equal((await verifyAdminCredentials(plainEnv, 'wrong', 'SuperStrongPassword!2026')).status, 401);
  assert.equal((await verifyAdminCredentials(plainEnv, 'soniclet_boss', 'wrong')).status, 401);
  const okPlain = await verifyAdminCredentials(plainEnv, 'soniclet_boss', 'SuperStrongPassword!2026');
  assert.equal(okPlain.ok, true);
  assert.equal(okPlain.adminId, 'soniclet_boss');

  const shaHex = crypto.createHash('sha256').update('HashedPass#99').digest('hex');
  const hashEnv: CloudflareEnv = {
    ADMIN_ID: 'owner',
    ADMIN_PASSWORD_HASH: `sha256:${shaHex}`,
    ADMIN_SESSION_SECRET: 'another-32-char-signing-secret-key',
  };
  assert.equal((await verifyAdminCredentials(hashEnv, 'owner', 'HashedPass#99')).ok, true);
  assert.equal((await verifyAdminCredentials(hashEnv, 'owner', 'bad')).ok, false);
});

test('HMAC session tokens sign, verify, and reject tampering', async () => {
  const env: CloudflareEnv = {
    ADMIN_ID: 'admin1',
    ADMIN_PASSWORD: 'secret-value-123',
    ADMIN_SESSION_SECRET: '0123456789abcdef0123456789abcdef',
    GITHUB_TOKEN: 'test-token-value',
    GITHUB_REPO: 'kexora/soniclet',
  };
  assert.equal(isGithubSyncConfigured(env), true);

  const { token, expiresAt } = await signAdminSessionToken(env, 'admin1');
  assert.ok(expiresAt > Date.now());

  const verified = await verifyAdminSessionToken(env, token);
  assert.equal(verified.valid, true);
  assert.equal(verified.adminId, 'admin1');

  const [payloadPart, sigPart] = token.split('.');
  const tamperedToken = `${payloadPart}.${sigPart.slice(0, -2)}xx`;
  const tamperedResult = await verifyAdminSessionToken(env, tamperedToken);
  assert.equal(tamperedResult.valid, false);
});

test('catalogMutations manages 1-file-per-category themes and compact songs', async () => {
  const mem = makeMemoryAdapter();

  // 1. Create theme -> initializes themes.json and songs/<slug>.json
  const created = await applyCatalogMutation(mem.adapter, {
    action: 'save-theme',
    isEdit: false,
    theme: {
      slug: 'chai-tapri',
      name: 'Chai Tapri',
      hindiTitle: 'चाय टपरी',
      topKicker: 'TAPRI LIVE',
      subKicker: 'Evening Chai',
      description: 'Hot chai & retro melodies',
      sfxKind: 'snip',
      sfxEnglishLabel: 'Chai Pour',
      sfxHindiLabel: 'चाय',
      moods: ['relaxed', 'happy'],
      bestTimePeriod: 'evening',
      accentColor: '#F59E0B',
      bgColor: '#120E0B',
      heroShadow: '#B45309',
      isBlocked: false,
      sortOrder: 0,
    },
  });
  assert.equal(created.themes.length, 1);
  assert.deepEqual(mem.songsStore()['chai-tapri'], []);

  // 2. Bulk import songs (with duplicate skipping)
  const imported = await applyCatalogMutation(mem.adapter, {
    action: 'bulk-import-songs',
    themeId: 'chai-tapri',
    skipDuplicates: true,
    songs: [
      {
        themeId: 'chai-tapri',
        videoId: 'dQw4w9WgXcQ',
        title: 'Classic Tune',
        artist: 'Artist A',
        language: 'Hindi',
        moods: ['happy'],
        durationSec: 210,
        durationLabel: '3:30',
        isBlocked: false,
        sortOrder: 0,
      },
      {
        themeId: 'chai-tapri',
        videoId: 'dQw4w9WgXcQ',
        title: 'Classic Tune Dup',
        artist: 'Artist A',
        language: 'Hindi',
        moods: ['happy'],
        durationSec: 210,
        durationLabel: '3:30',
        isBlocked: false,
        sortOrder: 1,
      },
    ],
  });
  assert.equal(imported.addedCount, 1);
  assert.equal(imported.skippedCount, 1);
  assert.equal(mem.songsStore()['chai-tapri'].length, 1);

  // 3. Block & unblock song
  await applyCatalogMutation(mem.adapter, {
    action: 'toggle-song-block',
    themeId: 'chai-tapri',
    videoId: 'dQw4w9WgXcQ',
    isBlocked: true,
  });
  assert.equal(mem.songsStore()['chai-tapri'][0].isBlocked, true);

  await applyCatalogMutation(mem.adapter, {
    action: 'toggle-song-block',
    themeId: 'chai-tapri',
    videoId: 'dQw4w9WgXcQ',
    isBlocked: false,
  });
  assert.equal('isBlocked' in mem.songsStore()['chai-tapri'][0], false);

  // 4. Delete theme removes category file too
  await applyCatalogMutation(mem.adapter, {
    action: 'delete-theme',
    themeId: 'chai-tapri',
  });
  assert.equal(mem.themesStore().length, 0);
  assert.equal('chai-tapri' in mem.songsStore(), false);
});

test('Cloudflare Worker entrypoint routes /api/admin/* handlers, static ASSETS, and SPA fallbacks', async () => {
  const { default: worker } = await import('../../src/worker');

  const assetsMap: Record<string, { body: string; contentType: string }> = {
    '/index.html': { body: '<!doctype html><title>Soniclet</title>', contentType: 'text/html' },
    '/catalog/themes.json': {
      body: JSON.stringify([{ id: 'deluxe-salon', slug: 'deluxe-salon', name: 'Deluxe Salon' }]),
      contentType: 'application/json',
    },
    '/catalog/songs/deluxe-salon.json': {
      body: JSON.stringify([]),
      contentType: 'application/json',
    },
  };

  const env: CloudflareEnv = {
    ADMIN_ID: 'worker_admin',
    ADMIN_PASSWORD: 'WorkerPassword!2026',
    ADMIN_SESSION_SECRET: 'worker-session-secret-0123456789abcdef',
    ASSETS: {
      fetch: async (input) => {
        const reqUrl = typeof input === 'string' ? input : input.url;
        const pathname = new URL(reqUrl).pathname;
        const match = assetsMap[pathname];
        if (!match) {
          return new Response('Not Found', { status: 404 });
        }
        return new Response(match.body, {
          status: 200,
          headers: { 'Content-Type': match.contentType },
        });
      },
    },
  };

  // 1. /api/admin/status
  const statusRes = await worker.fetch(new Request('https://soniclet.example/api/admin/status'), env);
  assert.equal(statusRes.status, 200);
  const statusJson = (await statusRes.json()) as { authConfigured: boolean; storageMode: string };
  assert.equal(statusJson.authConfigured, true);
  assert.equal(statusJson.storageMode, 'static-readonly');

  // 2. /api/admin/session before login -> 200 configured: true, authenticated: false, missing GITHUB_*
  const preSessionRes = await worker.fetch(new Request('https://soniclet.example/api/admin/session'), env);
  assert.equal(preSessionRes.status, 200);
  const preSessionJson = (await preSessionRes.json()) as {
    configured: boolean;
    authenticated: boolean;
    missing: string[];
  };
  assert.equal(preSessionJson.configured, true);
  assert.equal(preSessionJson.authenticated, false);
  assert.deepEqual(preSessionJson.missing, ['GITHUB_TOKEN', 'GITHUB_REPO']);

  // 2b. /api/admin/session with empty env -> configured: false, all 5 missing
  const emptySessionRes = await worker.fetch(
    new Request('https://soniclet.example/api/admin/session'),
    { ASSETS: env.ASSETS },
  );
  assert.equal(emptySessionRes.status, 200);
  const emptySessionJson = (await emptySessionRes.json()) as {
    configured: boolean;
    authenticated: boolean;
    missing: string[];
  };
  assert.equal(emptySessionJson.configured, false);
  assert.equal(emptySessionJson.authenticated, false);
  assert.deepEqual(emptySessionJson.missing, [
    'ADMIN_ID',
    'ADMIN_PASSWORD',
    'ADMIN_SESSION_SECRET',
    'GITHUB_TOKEN',
    'GITHUB_REPO',
  ]);

  // 3. /api/admin/login -> issues token & cookie
  const loginRes = await worker.fetch(
    new Request('https://soniclet.example/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ adminId: 'worker_admin', password: 'WorkerPassword!2026' }),
    }),
    env,
  );
  assert.equal(loginRes.status, 200);
  const loginJson = (await loginRes.json()) as { ok: boolean; token: string };
  assert.equal(loginJson.ok, true);
  assert.ok(loginJson.token);
  assert.ok(loginRes.headers.get('Set-Cookie')?.includes('HttpOnly'));

  // 4. /api/admin/catalog GET unauthenticated -> 401; authenticated -> 200 from ASSETS fallback
  const unauthCatalog = await worker.fetch(
    new Request('https://soniclet.example/api/admin/catalog'),
    env,
  );
  assert.equal(unauthCatalog.status, 401);

  const authCatalog = await worker.fetch(
    new Request('https://soniclet.example/api/admin/catalog', {
      headers: { Authorization: `Bearer ${loginJson.token}` },
    }),
    env,
  );
  assert.equal(authCatalog.status, 200);
  const catalogJson = (await authCatalog.json()) as { themes: Array<{ id: string }> };
  assert.equal(catalogJson.themes[0].id, 'deluxe-salon');

  // 5. /api/admin/logout
  const logoutRes = await worker.fetch(
    new Request('https://soniclet.example/api/admin/logout', { method: 'POST' }),
    env,
  );
  assert.equal(logoutRes.status, 200);
  assert.ok(logoutRes.headers.get('Set-Cookie')?.includes('Max-Age=0'));

  // 6. Unknown /api route -> JSON 404; missing /catalog/*.json -> JSON 404; SPA route -> /index.html 200
  const unknownApi = await worker.fetch(new Request('https://soniclet.example/api/unknown'), env);
  assert.equal(unknownApi.status, 404);
  assert.ok((unknownApi.headers.get('Content-Type') ?? '').includes('json'));

  const missingCatalog = await worker.fetch(
    new Request('https://soniclet.example/catalog/songs/nope.json'),
    env,
  );
  assert.equal(missingCatalog.status, 404);

  const spaRoute = await worker.fetch(new Request('https://soniclet.example/custom-station'), env);
  assert.equal(spaRoute.status, 200);
  assert.ok((await spaRoute.text()).includes('Soniclet'));
});
