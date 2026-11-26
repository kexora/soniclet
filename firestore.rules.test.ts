import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  sanitizeSongPayload,
  sanitizeThemePayload,
  SLUG_ID_REGEX,
  HEX_COLOR_REGEX,
} from './src/utils/firebaseCatalog';

const RULES_CONTENT = fs.readFileSync(path.resolve(process.cwd(), 'firestore.rules'), 'utf8');
const BLUEPRINT = JSON.parse(
  fs.readFileSync(path.resolve(process.cwd(), 'firebase-blueprint.json'), 'utf8'),
);

test('Phase 4 Global Safety Net: firestore.rules starts with default-deny catch-all', () => {
  assert.match(RULES_CONTENT, /rules_version\s*=\s*'2';/);
  assert.match(RULES_CONTENT, /match\s+\/\{document=\*\*\}\s*\{\s*allow read, write:\s*if false;\s*\}/);
});

test('Dirty Dozen #1 & #2: unauthenticated and non-admin writes are strictly blocked on themes/songs/admins', () => {
  for (const col of ['admins/{adminUid}', 'themes/{themeId}', 'songs/{songId}']) {
    const idx = RULES_CONTENT.indexOf(`match /${col}`);
    assert.ok(idx !== -1, `Missing match block for ${col}`);
    const block = RULES_CONTENT.slice(idx, idx + 1400);
    assert.match(block, /allow create:[\s\S]*?isAdmin\(\)/);
    assert.match(block, /allow update:[\s\S]*?isAdmin\(\)/);
    assert.match(block, /allow delete:[\s\S]*?isAdmin\(\)/);
  }
});

test('Dirty Dozen #3: email spoofing blocked — isAdmin strictly requires email_verified == true', () => {
  assert.match(RULES_CONTENT, /function isVerifiedEmail\(\)[\s\S]*?request\.auth\.token\.email_verified == true/);
  assert.match(RULES_CONTENT, /function isAdmin\(\)[\s\S]*?isVerifiedEmail\(\)/);
});

test('Dirty Dozen #4 & #5: PII isolation on /admins prevents self-escalation and non-admin reads', () => {
  const adminsBlock = RULES_CONTENT.slice(
    RULES_CONTENT.indexOf('match /admins/{adminUid}'),
    RULES_CONTENT.indexOf('match /themes/{themeId}'),
  );
  assert.match(adminsBlock, /allow get:\s*if isValidId\(adminUid\) && isAdmin\(\);/);
  assert.match(adminsBlock, /allow list:\s*if isAdmin\(\);/);
  assert.match(adminsBlock, /allow create:[\s\S]*?isAdmin\(\)/);
});

test('Dirty Dozen #6: blocked themes and songs are unreadable by public users on both get and list', () => {
  const themesBlock = RULES_CONTENT.slice(
    RULES_CONTENT.indexOf('match /themes/{themeId}'),
    RULES_CONTENT.indexOf('match /songs/{songId}'),
  );
  const songsBlock = RULES_CONTENT.slice(
    RULES_CONTENT.indexOf('match /songs/{songId}'),
    RULES_CONTENT.indexOf('match /livePresence/{sessionId}'),
  );
  assert.match(themesBlock, /existing\(\)\.isBlocked == false \|\| isAdmin\(\)/);
  assert.match(songsBlock, /existing\(\)\.isBlocked == false \|\| isAdmin\(\)/);
});

test('Dirty Dozen #7: shadow field injection blocked by hasAll + hasOnly + affectedKeys().hasOnly()', () => {
  assert.match(RULES_CONTENT, /function isValidTheme\(data\)[\s\S]*?data\.keys\(\)\.hasOnly\(/);
  assert.match(RULES_CONTENT, /function isValidSong\(data\)[\s\S]*?data\.keys\(\)\.hasOnly\(/);
  assert.match(RULES_CONTENT, /function isValidPresence\(data\)[\s\S]*?data\.keys\(\)\.hasOnly\(/);
  assert.match(RULES_CONTENT, /affectedKeys\(\)\.hasOnly\(/);
});

test('Dirty Dozen #8: orphaned songs blocked by Master Gate exists(/themes/$(incoming().themeId))', () => {
  const songsBlock = RULES_CONTENT.slice(
    RULES_CONTENT.indexOf('match /songs/{songId}'),
    RULES_CONTENT.indexOf('match /livePresence/{sessionId}'),
  );
  assert.match(
    songsBlock,
    /exists\(\/databases\/\$\(database\)\/documents\/themes\/\$\(incoming\(\)\.themeId\)\)/,
  );
});

test('Dirty Dozen #9 & #10: immutable fields & server timestamp integrity enforced', () => {
  assert.match(RULES_CONTENT, /incoming\(\)\.createdBy == existing\(\)\.createdBy/);
  assert.match(RULES_CONTENT, /incoming\(\)\.createdAt == existing\(\)\.createdAt/);
  assert.match(RULES_CONTENT, /incoming\(\)\.createdAt == request\.time/);
  assert.match(RULES_CONTENT, /incoming\(\)\.updatedAt == request\.time/);
});

test('Dirty Dozen #11 & #12: defensive payload sanitization enforces blueprint constraints & rejects poisoned values', () => {
  assert.ok(BLUEPRINT.entities.StationTheme);
  assert.ok(BLUEPRINT.entities.StationSong);
  assert.ok(BLUEPRINT.entities.LiveListenerPresence);

  const sanitizedTheme = sanitizeThemePayload(
    {
      slug: 'Chai Tapri!!',
      name: 'X'.repeat(200),
      hindiTitle: 'चाय टपरी',
      topKicker: 'Evening chai',
      subKicker: 'Hot cutting chai',
      description: 'D'.repeat(500),
      sfxKind: 'horn',
      sfxEnglishLabel: 'Horn',
      sfxHindiLabel: 'हॉर्न',
      moods: ['relaxed'],
      bestTimePeriod: 'evening',
      accentColor: 'not-a-hex',
      bgColor: '#111111',
      heroShadow: '#222222',
      isBlocked: false,
      sortOrder: 99999,
    },
    'admin_uid_123',
  );

  assert.equal(SLUG_ID_REGEX.test(sanitizedTheme.id), true);
  assert.equal(sanitizedTheme.name.length, 80);
  assert.equal(sanitizedTheme.description.length, 300);
  assert.equal(HEX_COLOR_REGEX.test(sanitizedTheme.accentColor), true);
  assert.equal(sanitizedTheme.sortOrder, 1000);

  assert.throws(() =>
    sanitizeSongPayload(
      {
        themeId: 'raju-mistri',
        videoId: 'bad',
        title: 'Test',
        artist: 'Artist',
        language: 'Hindi',
        moods: ['relaxed'],
        durationSec: 200,
        durationLabel: '3:20',
        isBlocked: false,
        sortOrder: 0,
      },
      'admin_uid_123',
    ),
  );
});

test('High-scale /publicCatalog/snapshot rule allows single-doc public get and blocks non-admin writes', () => {
  assert.ok(BLUEPRINT.entities.PublicCatalogSnapshot);
  const blockStart = RULES_CONTENT.indexOf('match /publicCatalog/{docId}');
  assert.ok(blockStart !== -1, 'Missing /publicCatalog/{docId} block');
  const block = RULES_CONTENT.slice(blockStart, RULES_CONTENT.indexOf('match /livePresence/{sessionId}'));
  assert.match(block, /allow get:\s*if docId == 'snapshot';/);
  assert.match(block, /allow list:\s*if isAdmin\(\);/);
  assert.match(block, /allow create:[\s\S]*?isValidCatalogSnapshot\(incoming\(\)\)[\s\S]*?isAdmin\(\)/);
  assert.match(block, /allow update:[\s\S]*?isValidCatalogSnapshot\(incoming\(\)\)[\s\S]*?isAdmin\(\)/);
  assert.match(block, /allow delete:[\s\S]*?isAdmin\(\)/);
});

test('Theme optional iconId & artworkUrl rules enforce safe HTTPS URLs and allowlisted modes', () => {
  assert.match(RULES_CONTENT, /data\.artworkMode in \['default', 'svg', 'image', 'video'\]/);
  assert.match(RULES_CONTENT, /data\.artworkUrl\.matches\('\^https:\/\/\.\*\$'\)/);
  assert.match(RULES_CONTENT, /'happy'[\s\S]*'romantic'[\s\S]*'sad'[\s\S]*'breakup'[\s\S]*'party'[\s\S]*'relaxed'[\s\S]*'energetic'[\s\S]*'flirty'/);
});

