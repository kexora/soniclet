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
