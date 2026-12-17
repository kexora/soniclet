import test from 'node:test';
import assert from 'node:assert/strict';
import { THEMES } from '../pages/routes';
import type { CatalogSongEntry, CatalogThemeEntry } from '../types/catalog';
import {
  buildDefaultSeedThemes,
  compactSongToEntry,
  entryToCompactSong,
  extractBuiltInSongsForTheme,
  extractYouTubeVideoId,
  mergePublicCatalog,
  parseBulkPlaylistText,
  parseDurationInput,
  prepareBulkImportTracks,
  slugifyThemeId,
} from './catalogEngine';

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

test('compactSongToEntry and entryToCompactSong round-trip compact catalog songs losslessly', () => {
  const entry = compactSongToEntry(
    'salon-and-chill',
    {
      videoId: 'd_zaA4Dyc3Y',
      title: 'Tumse Milke Dil ka Jo Haal Kiya Kare',
      artist: 'AKS Music Studios',
      language: 'Hindi',
      moods: ['romantic', 'happy'],
      duration: '3:45',
    },
    0,
  );
  assert.equal(entry.themeId, 'salon-and-chill');
  assert.equal(entry.durationSec, 225);
  assert.equal(entry.isBlocked, false);

  const compact = entryToCompactSong(entry);
  assert.deepEqual(compact, {
    videoId: 'd_zaA4Dyc3Y',
    title: 'Tumse Milke Dil ka Jo Haal Kiya Kare',
    artist: 'AKS Music Studios',
    language: 'Hindi',
    moods: ['romantic', 'happy'],
    duration: '3:45',
  });
});

test('built-in themes have zero embedded songs and buildDefaultSeedThemes covers all 10 stations', () => {
  const themes = buildDefaultSeedThemes(THEMES);
  assert.equal(themes.length, 10);
  for (const t of THEMES) {
    assert.equal(t.seedTracks.length, 0, `Theme ${t.id} should not contain embedded songs`);
    assert.equal(t.defaultPlaylistUrl, '');
  }
  const allSongs = THEMES.flatMap((t) => extractBuiltInSongsForTheme(t));
  assert.equal(allSongs.length, 0);
});

test('mergePublicCatalog keeps all themes always active (even with 0 songs) while excluding blocked songs', () => {
  const catalogThemes: CatalogThemeEntry[] = [
    {
      id: 'salon-and-chill',
      slug: 'salon-and-chill',
      name: 'Salon & Chill',
      hindiTitle: 'सैलून एंड चिल',
      topKicker: 'CHAIR NO. 04',
      subKicker: 'Smooth & Relaxing',
      description: 'Salon chill tracks',
      sfxKind: 'snip',
      sfxEnglishLabel: 'Snip & Spray',
      sfxHindiLabel: 'कैंची कट',
      moods: ['relaxed'],
      bestTimePeriod: 'workday',
      accentColor: '#38BDF8',
      bgColor: '#0C1419',
      heroShadow: '#0284C7',
      isBuiltIn: true,
      sortOrder: 0,
    },
    {
      id: 'gym-and-josh',
      slug: 'gym-and-josh',
      name: 'Gym & Josh',
      hindiTitle: 'जिम एंड जोश',
      topKicker: 'HEAVY SET',
      subKicker: 'Workout Anthems',
      description: 'Empty 0-song theme stays active',
      sfxKind: 'hammer',
      sfxEnglishLabel: 'Power Drop',
      sfxHindiLabel: 'दमदार बीट',
      moods: ['energetic', 'party'],
      bestTimePeriod: 'morning',
      accentColor: '#34D399',
      bgColor: '#0A140E',
      heroShadow: '#059669',
      isBuiltIn: true,
      sortOrder: 1,
    },
  ];

  const catalogSongs: CatalogSongEntry[] = [
    {
      id: 's1',
      themeId: 'salon-and-chill',
      videoId: 'VNs_cCtdbPc',
      title: 'Allowed Song',
      artist: 'AP Dhillon',
      language: 'Punjabi',
      moods: ['relaxed'],
      durationSec: 254,
      durationLabel: '4:14',
      thumbnail: '',
      isBlocked: false,
      sortOrder: 0,
    },
    {
      id: 's2',
      themeId: 'salon-and-chill',
      videoId: 'T94PHkuydcw',
      title: 'Blocked Song',
      artist: 'Hidden Artist',
      language: 'Hindi',
      moods: ['relaxed'],
      durationSec: 210,
      durationLabel: '3:30',
      thumbnail: '',
      isBlocked: true,
      sortOrder: 1,
    },
  ];

  const merged = mergePublicCatalog(THEMES, catalogThemes, catalogSongs);
  assert.equal(merged.isCatalogBacked, true);
  assert.equal(merged.themes.length, 2);
  assert.equal(merged.themes[0].id, 'salon-and-chill');
  assert.equal(merged.themes[0].seedTracks.length, 1);
  assert.equal(merged.themes[0].seedTracks[0].title, 'Allowed Song');
  assert.equal(merged.themes[1].id, 'gym-and-josh');
  assert.equal(merged.themes[1].seedTracks.length, 0);

  const emptyMerged = mergePublicCatalog(THEMES, [], []);
  assert.equal(emptyMerged.isCatalogBacked, false);
  assert.ok(emptyMerged.themes.every((t) => t.seedTracks.length === 0));
});

test('parseBulkPlaylistText & prepareBulkImportTracks parse mixed links and flag duplicates', () => {
  const input = [
    'Kesariya | Arijit Singh | https://music.youtube.com/watch?v=BddP6PYo2gs',
    'https://youtu.be/VNs_cCtdbPc',
    'https://www.youtube.com/watch?v=VNs_cCtdbPc',
    'not a valid line',
  ].join('\n');

  const parsed = parseBulkPlaylistText(input, 'Hindi', ['relaxed']);
  assert.equal(parsed.length, 2);
  assert.equal(parsed[0].videoId, 'BddP6PYo2gs');
  assert.equal(parsed[0].title, 'Kesariya');
  assert.equal(parsed[0].artist, 'Arijit Singh');
  assert.equal(parsed[1].videoId, 'VNs_cCtdbPc');

  const existing: CatalogSongEntry[] = [
    {
      id: 'existing-1',
      themeId: 'gym-and-josh',
      videoId: 'VNs_cCtdbPc',
      title: 'Brown Munde',
      artist: 'AP Dhillon',
      language: 'Punjabi',
      moods: ['energetic'],
      durationSec: 254,
      durationLabel: '4:14',
      thumbnail: '',
      isBlocked: false,
      sortOrder: 0,
    },
  ];

  const prepared = prepareBulkImportTracks(parsed, existing, 'Hindi', ['sad'], false);
  assert.equal(prepared.length, 2);
  assert.equal(prepared[0].isDuplicate, false);
  assert.equal(prepared[0].selected, true);
  assert.equal(prepared[0].language, 'Hindi');
  assert.deepEqual(prepared[0].moods, ['sad']);
  assert.equal(prepared[1].isDuplicate, true);
  assert.equal(prepared[1].selected, false);
});
