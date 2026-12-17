import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import test from 'node:test';
import type { CatalogThemeEntry, CompactCatalogSong } from '../../src/types/catalog';
import {
  githubDeleteFile,
  githubWriteJsonFile,
  isAdminAuthConfigured,
  isGithubSyncConfigured,
  resolveAdminEnv,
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

test('admin credential verification handles unconfigured, invalid, plaintext, trimmed, and sha256 hashes', async () => {
  const unconfigured: CloudflareEnv = {};
  assert.equal(isAdminAuthConfigured(unconfigured), false);
  const res503 = await verifyAdminCredentials(unconfigured, 'admin', 'pass');
  assert.equal(res503.ok, false);
  assert.equal(res503.status, 503);
  assert.ok(res503.missing?.includes('ADMIN_ID'));
  assert.ok(res503.missing?.includes('ADMIN_PASSWORD'));
  assert.ok(res503.error?.startsWith('Missing env vars:'));

  const plainEnv: CloudflareEnv = {
    ADMIN_ID: ' soniclet_boss \n',
    ADMIN_PASSWORD: ' SuperStrongPassword!2026 \n',
    ADMIN_SESSION_SECRET: 'random-32-char-session-signing-secret',
  };
  assert.equal(isAdminAuthConfigured(plainEnv), true);
  assert.equal((await verifyAdminCredentials(plainEnv, 'wrong', 'SuperStrongPassword!2026')).status, 401);
  assert.equal((await verifyAdminCredentials(plainEnv, 'soniclet_boss', 'wrong')).status, 401);
  const okPlain = await verifyAdminCredentials(plainEnv, 'soniclet_boss', 'SuperStrongPassword!2026');
  assert.equal(okPlain.ok, true);
  assert.equal(okPlain.adminId, 'soniclet_boss');

  const resolved = resolveAdminEnv({ ADMIN_ID: '  user1 ' });
  assert.equal(resolved.ADMIN_ID, 'user1');
  assert.equal(resolved.GITHUB_BRANCH, 'main');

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
      sortOrder: 0,
    },
  });
  assert.equal(created.themes.length, 1);
  assert.deepEqual(mem.songsStore()['chai-tapri'], []);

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

  await applyCatalogMutation(mem.adapter, {
    action: 'delete-theme',
    themeId: 'chai-tapri',
  });
  assert.equal(mem.themesStore().length, 0);
  assert.equal('chai-tapri' in mem.songsStore(), false);
});

test('githubWriteJsonFile and githubDeleteFile fetch fresh SHA with no-store & Soniclet-Admin UA and auto-retry 409 conflicts', async () => {
  const originalFetch = globalThis.fetch;
  const calls: Array<{ url: string; method: string; ua: string | null; cacheControl: string | null; bodySha?: string }> = [];
  let putAttempt = 0;
  let deleteAttempt = 0;

  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const reqUrl = typeof input === 'string' ? input : input.toString();
    const method = (init?.method ?? 'GET').toUpperCase();
    const headers = new Headers(init?.headers);
    let bodySha: string | undefined;
    if (typeof init?.body === 'string') {
      bodySha = (JSON.parse(init.body) as { sha?: string }).sha;
    }
    calls.push({
      url: reqUrl,
      method,
      ua: headers.get('User-Agent'),
      cacheControl: headers.get('Cache-Control'),
      bodySha,
    });

    if (method === 'GET') {
      const shaValue = putAttempt === 0 && deleteAttempt === 0 ? 'sha-stale' : 'sha-fresh';
      return new Response(JSON.stringify({ sha: shaValue }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (method === 'PUT') {
      putAttempt += 1;
      if (putAttempt === 1) {
        return new Response(JSON.stringify({ message: 'does not match expected sha' }), { status: 409 });
      }
      return new Response(JSON.stringify({ content: { sha: 'sha-committed' } }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (method === 'DELETE') {
      deleteAttempt += 1;
      if (deleteAttempt === 1) {
        return new Response(JSON.stringify({ message: 'sha mismatch' }), { status: 409 });
      }
      return new Response(JSON.stringify({ commit: { sha: 'deleted-ok' } }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    return new Response('Unhandled', { status: 500 });
  }) as typeof fetch;

  try {
    const env: CloudflareEnv = {
      GITHUB_TOKEN: 'ghp_test_token',
      GITHUB_REPO: 'kexora/soniclet',
      GITHUB_BRANCH: 'main',
    };

    const nextSha = await githubWriteJsonFile(
      env,
      'public/catalog/themes.json',
      [{ id: 'salon-and-chill' }],
      'test update',
    );
    assert.equal(nextSha, 'sha-committed');
    assert.equal(calls[0].method, 'GET');
    assert.ok(calls[0].url.includes('ref=main'));
    assert.equal(calls[0].ua, 'Soniclet-Admin');
    assert.equal(calls[0].cacheControl, 'no-store');
    assert.equal(calls[1].bodySha, 'sha-stale');
    assert.equal(calls[2].method, 'GET');
    assert.equal(calls[3].bodySha, 'sha-fresh');

    await githubDeleteFile(env, 'public/catalog/songs/temp.json', 'test delete');
    const deleteCalls = calls.filter((c) => c.method === 'DELETE');
    assert.equal(deleteCalls.length, 2);
    assert.equal(deleteCalls[1].bodySha, 'sha-fresh');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('Cloudflare Worker entrypoint routes GET/POST/PUT/DELETE /api/admin/*, reports missing vars, and handles static ASSETS', async () => {
  const { default: worker } = await import('../../src/worker');

  const assetsMap: Record<string, { body: string; contentType: string }> = {
    '/index.html': { body: '<!doctype html><title>Soniclet</title>', contentType: 'text/html' },
    '/catalog/themes.json': {
      body: JSON.stringify([{ id: 'salon-and-chill', slug: 'salon-and-chill', name: 'Salon & Chill' }]),
      contentType: 'application/json',
    },
    '/catalog/songs/salon-and-chill.json': {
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

  // 2. /api/admin/session with empty env -> configured: false, all 5 missing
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

  // 2b. /api/admin/catalog POST with empty env -> 503 { error: "Missing env vars: ...", missing: [...] }
  const missingEnvCatalogPost = await worker.fetch(
    new Request('https://soniclet.example/api/admin/catalog', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'sync-defaults' }),
    }),
    { ASSETS: env.ASSETS },
  );
  assert.equal(missingEnvCatalogPost.status, 503);
  const missingEnvCatalogJson = (await missingEnvCatalogPost.json()) as {
    error: string;
    missing: string[];
  };
  assert.ok(missingEnvCatalogJson.error.startsWith('Missing env vars:'));
  assert.ok(missingEnvCatalogJson.missing.includes('ADMIN_ID'));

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
  const setCookie = loginRes.headers.get('Set-Cookie') ?? '';
  assert.ok(setCookie.includes('HttpOnly'));
  const cookiePair = setCookie.split(';')[0];

  // 4. Stale Bearer token + valid Cookie -> still authenticates cleanly!
  const authCatalogViaCookie = await worker.fetch(
    new Request('https://soniclet.example/api/admin/catalog', {
      headers: {
        Authorization: 'Bearer stale.invalid.token',
        Cookie: cookiePair,
      },
    }),
    env,
  );
  assert.equal(authCatalogViaCookie.status, 200);
  const catalogJson = (await authCatalogViaCookie.json()) as { themes: Array<{ id: string }> };
  assert.equal(catalogJson.themes[0].id, 'salon-and-chill');

  // 5. PUT /api/admin/catalog and DELETE /api/admin/catalog & /api/admin/sync when GITHUB_* unset -> 503 with missing array
  for (const req of [
    new Request('https://soniclet.example/api/admin/catalog', {
      method: 'PUT',
      headers: { Authorization: `Bearer ${loginJson.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'sync-defaults' }),
    }),
    new Request('https://soniclet.example/api/admin/catalog?themeId=salon-and-chill', {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${loginJson.token}` },
    }),
    new Request('https://soniclet.example/api/admin/sync', {
      method: 'POST',
      headers: { Authorization: `Bearer ${loginJson.token}` },
    }),
  ]) {
    const res = await worker.fetch(req, env);
    assert.equal(res.status, 503);
    const body = (await res.json()) as { error: string; missing: string[] };
    assert.ok(body.error.includes('Missing env vars:'));
    assert.deepEqual(body.missing, ['GITHUB_TOKEN', 'GITHUB_REPO']);
  }

  // 6. /api/admin/logout
  const logoutRes = await worker.fetch(
    new Request('https://soniclet.example/api/admin/logout', { method: 'POST' }),
    env,
  );
  assert.equal(logoutRes.status, 200);
  assert.ok(logoutRes.headers.get('Set-Cookie')?.includes('Max-Age=0'));

  // 7. Unknown /api route -> JSON 404; missing /catalog/*.json -> JSON 404; SPA route -> /index.html 200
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
