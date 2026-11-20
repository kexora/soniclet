import test from 'node:test';
import assert from 'node:assert/strict';
import { THEMES } from '../pages/routes';
import type { FirestoreSongDoc, FirestoreThemeDoc } from '../types/firebase';
import {
  aggregateActivePresence,
  buildDefaultSeedThemes,
  extractBuiltInSongsForTheme,
  extractYouTubeVideoId,
  mergePublicCatalog,
  parseDurationInput,
  slugifyThemeId,
} from './firebaseCatalog';

test('extractYouTubeVideoId handles full URLs, short links, YT Music, shorts, and raw IDs', () => {
  assert.equal(extractYouTubeVideoId('https://www.youtube.com/watch?v=VNs_cCtdbPc'), 'VNs_cCtdbPc');
  assert.equal(extractYouTubeVideoId('https://youtu.be/T94PHkuydcw?t=42'), 'T94PHkuydcw');
  assert.equal(
    extractYouTubeVideoId('https://music.youtube.com/watch?v=eKIpHujNdX0&list=RDAMVM'),
    'eKIpHujNdX0',
  );
  assert.equal(extractYouTubeVideoId('https://www.youtube.com/shorts/dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(extractYouTubeVideoId('VNs_cCtdbPc'), 'VNs_cCtdbPc');
  assert.equal(extractYouTubeVideoId('not valid!'), null);
});

test('slugifyThemeId and parseDurationInput normalize inputs cleanly', () => {
  assert.equal(slugifyThemeId('Chai & Samosa 90s!'), 'chai-samosa-90s');
  assert.deepEqual(parseDurationInput('4:15'), { durationSec: 255, durationLabel: '4:15' });
  assert.deepEqual(parseDurationInput(185), { durationSec: 185, durationLabel: '3:05' });
});

test('buildDefaultSeedThemes & extractBuiltInSongsForTheme cover all 7 existing stations', () => {
  const themes = buildDefaultSeedThemes(THEMES, 'owner_uid');
  assert.equal(themes.length, 7);
  const allSongs = THEMES.flatMap((t) => extractBuiltInSongsForTheme(t, 'owner_uid'));
  assert.ok(allSongs.length >= 25, `Expected at least 25 built-in songs, got ${allSongs.length}`);
  for (const song of allSongs) {
    assert.ok(song.language.length >= 2);
    assert.ok(song.moods.length >= 1);
    assert.equal(song.isBlocked, false);
  }
});

test('mergePublicCatalog excludes blocked themes and blocked songs while keeping custom themes playable', () => {
  const fsThemes: FirestoreThemeDoc[] = [
    {
      id: 'raju-mistri',
      slug: 'raju-mistri',
      name: 'Raju Mistri',
      hindiTitle: 'राजू मिस्त्री',
      topKicker: 'Site 12',
      subKicker: 'Cement & Beats',
      description: 'Work beats',
      sfxKind: 'hammer',
      sfxEnglishLabel: 'Hammer Tap',
      sfxHindiLabel: 'थपाकी मार',
      moods: ['desi-hustle'],
      bestTimePeriod: 'workday',
      accentColor: '#F97316',
      bgColor: '#120C08',
      heroShadow: '#C2410C',
      isBuiltIn: true,
      isBlocked: false,
      sortOrder: 0,
      createdBy: 'uid1',
    },
    {
      id: 'blocked-station',
      slug: 'blocked-station',
      name: 'Blocked Station',
      hindiTitle: 'ब्लॉक स्टेशन',
      topKicker: '',
      subKicker: '',
      description: '',
      sfxKind: 'horn',
      sfxEnglishLabel: 'Horn',
      sfxHindiLabel: 'हॉर्न',
      moods: ['chill'],
      bestTimePeriod: 'evening',
      accentColor: '#38BDF8',
      bgColor: '#0C1118',
      heroShadow: '#0284C7',
      isBuiltIn: false,
      isBlocked: true,
      sortOrder: 1,
      createdBy: 'uid1',
    },
  ];

  const fsSongs: FirestoreSongDoc[] = [
    {
      id: 's1',
      themeId: 'raju-mistri',
      videoId: 'VNs_cCtdbPc',
      title: 'Allowed Song',
      artist: 'AP Dhillon',
      language: 'Punjabi',
      moods: ['desi-hustle'],
      durationSec: 254,
      durationLabel: '4:14',
      thumbnail: '',
      isBlocked: false,
      sortOrder: 0,
      createdBy: 'uid1',
    },
    {
      id: 's2',
      themeId: 'raju-mistri',
      videoId: 'T94PHkuydcw',
      title: 'Blocked Song',
      artist: 'Hidden Artist',
      language: 'Hindi',
      moods: ['desi-hustle'],
      durationSec: 210,
      durationLabel: '3:30',
      thumbnail: '',
      isBlocked: true,
      sortOrder: 1,
      createdBy: 'uid1',
    },
  ];

  const merged = mergePublicCatalog(THEMES, fsThemes, fsSongs);
  assert.equal(merged.isFirebaseBacked, true);
  assert.equal(merged.themes.length, 1);
  assert.equal(merged.themes[0].id, 'raju-mistri');
  assert.equal(merged.themes[0].seedTracks.length, 1);
  assert.equal(merged.themes[0].seedTracks[0].title, 'Allowed Song');
});

test('aggregateActivePresence counts only active sessions within TTL window per theme', () => {
  const now = 1_700_000_000_000;
  const res = aggregateActivePresence(
    [
      { sessionId: 's1', themeId: 'raju-mistri', isActive: true, updatedAtMs: now - 5_000 },
      { sessionId: 's2', themeId: 'raju-mistri', isActive: true, updatedAtMs: now - 20_000 },
      { sessionId: 's3', themeId: 'deluxe-salon', isActive: true, updatedAtMs: now - 10_000 },
      { sessionId: 's4', themeId: 'raju-mistri', isActive: false, updatedAtMs: now - 2_000 },
      { sessionId: 's5', themeId: 'bus-driver', isActive: true, updatedAtMs: now - 90_000 },
    ],
    now,
    55_000,
  );
  assert.equal(res.totalListeners, 3);
  assert.equal(res.countsByTheme['raju-mistri'], 2);
  assert.equal(res.countsByTheme['deluxe-salon'], 1);
  assert.equal(res.countsByTheme['bus-driver'], undefined);
});
