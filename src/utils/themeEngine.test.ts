import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_PREFERENCES, THEMES, THEME_MAP } from '../data/themes';
import {
  filterTracksDynamically,
  findBestThemeForMood,
  getAvailableMoodsForTracks,
  getTimePeriod,
  recordThemeFeedback,
  selectNextAutoTheme,
  shuffleTracksForListener,
} from './themeEngine';

test('getTimePeriod maps hours into morning, workday, evening, and lateNight', () => {
  assert.equal(getTimePeriod(7), 'morning');
  assert.equal(getTimePeriod(14), 'workday');
  assert.equal(getTimePeriod(19), 'evening');
  assert.equal(getTimePeriod(23), 'lateNight');
  assert.equal(getTimePeriod(3), 'lateNight');
});

test('selectNextAutoTheme returns null when autoSwitchEnabled is false', () => {
  const prefs = { ...DEFAULT_PREFERENCES, autoSwitchEnabled: false };
  assert.equal(selectNextAutoTheme(prefs, 'bus-driver', 23, 5), null);
});

test('selectNextAutoTheme rotates across preferredThemeIds in every-n-tracks mode', () => {
  const prefs = {
    ...DEFAULT_PREFERENCES,
    autoSwitchEnabled: true,
    autoSwitchMode: 'every-n-tracks' as const,
    tracksPerSwitch: 3,
    preferredThemeIds: ['bus-driver', 'deluxe-salon', 'corporate-majdoor'] as const,
  };

  assert.equal(selectNextAutoTheme({ ...prefs, preferredThemeIds: [...prefs.preferredThemeIds] }, 'bus-driver', 22, 2), null);
  const res = selectNextAutoTheme({ ...prefs, preferredThemeIds: [...prefs.preferredThemeIds] }, 'bus-driver', 22, 3);
  assert.ok(res);
  assert.equal(res.nextThemeId, 'deluxe-salon');
});

test('selectNextAutoTheme selects scheduled theme in smart-clock mode', () => {
  const prefs = {
    ...DEFAULT_PREFERENCES,
    autoSwitchEnabled: true,
    autoSwitchMode: 'smart-clock' as const,
  };
  const res = selectNextAutoTheme(prefs, 'bus-driver', 9, 1);
  assert.ok(res);
  assert.equal(res.nextThemeId, 'papa-ke-gaane');
});

test('selectNextAutoTheme picks highest affinity/mood theme in mood-affinity mode', () => {
  const prefs = {
    ...DEFAULT_PREFERENCES,
    autoSwitchEnabled: true,
    autoSwitchMode: 'mood-affinity' as const,
    tracksPerSwitch: 2,
    selectedMoods: ['party' as const],
    themeAffinities: {
      ...DEFAULT_PREFERENCES.themeAffinities,
      'bhojpuri-bangers': 18,
    },
  };
  const res = selectNextAutoTheme(prefs, 'bus-driver', 20, 2);
  assert.ok(res);
  assert.equal(res.nextThemeId, 'bhojpuri-bangers');
});

test('recordThemeFeedback adjusts theme affinity within bounds [1, 20]', () => {
  const liked = recordThemeFeedback(DEFAULT_PREFERENCES, 'bartan-time', 'like');
  assert.equal(liked.themeAffinities['bartan-time'], 7);

  const skipped = recordThemeFeedback(DEFAULT_PREFERENCES, 'bartan-time', 'skip');
  assert.equal(skipped.themeAffinities['bartan-time'], 4);
});

test('filterTracksDynamically filters by language & mood with graceful non-empty fallback', () => {
  const busTheme = THEME_MAP['bus-driver'];
  const sampleTracks = [
    {
      id: 't1',
      videoId: 'VNs_cCtdbPc',
      title: 'Brown Munde',
      artist: 'AP Dhillon',
      durationSec: 254,
      durationLabel: '4:14',
      language: 'Punjabi',
      moods: ['energetic' as const, 'party' as const],
    },
    {
      id: 't2',
      videoId: 'T94PHkuydcw',
      title: 'Kun Faya Kun',
      artist: 'A.R. Rahman',
      durationSec: 470,
      durationLabel: '7:50',
      language: 'Hindi',
      moods: ['relaxed' as const, 'sad' as const],
    },
  ];
  const punjabiOnly = filterTracksDynamically(sampleTracks, busTheme.moods, 'Punjabi', 'all');
  assert.equal(punjabiOnly.effectiveLanguage, 'Punjabi');
  assert.equal(punjabiOnly.usedFallback, false);
  assert.ok(punjabiOnly.tracks.every((t) => t.language === 'Punjabi'));

  // Impossible combination (Bhojpuri + breakup) gracefully falls back rather than returning 0 tracks
  const combo = filterTracksDynamically(sampleTracks, busTheme.moods, 'Bhojpuri', 'breakup');
  assert.ok(combo.tracks.length > 0);
  assert.equal(combo.usedFallback, true);
});

test('findBestThemeForMood keeps matching theme or dynamically switches to best matching station', () => {
  // 'romantic' is already in 'bus-driver', so keep 'bus-driver'
  assert.equal(
    findBestThemeForMood(THEMES, {}, DEFAULT_PREFERENCES, 'bus-driver', 'romantic'),
    'bus-driver',
  );
  // 'relaxed' is not in 'bhojpuri-bangers', so dynamically switch to highest-affinity matching theme ('bus-driver')
  assert.equal(
    findBestThemeForMood(THEMES, {}, DEFAULT_PREFERENCES, 'bhojpuri-bangers', 'relaxed'),
    'bus-driver',
  );
});

test('getAvailableMoodsForTracks strictly returns moods present in the active theme songs without leaking other moods', () => {
  assert.deepEqual(getAvailableMoodsForTracks([], ['romantic', 'relaxed']), [
    { mood: 'romantic', count: 0 },
    { mood: 'relaxed', count: 0 },
  ]);

  const scopedTracks = [
    {
      id: 's1',
      videoId: 'abc123def45',
      title: 'Saat Samundar Paar',
      artist: 'Sadhana Sargam',
      durationSec: 385,
      durationLabel: '6:25',
      language: 'Hindi',
      moods: ['party' as const, 'romantic' as const],
    },
    {
      id: 's2',
      videoId: 'xyz987uvw65',
      title: 'Tip Tip Barsa Paani',
      artist: 'Alka Yagnik',
      durationSec: 360,
      durationLabel: '6:00',
      language: 'Hindi',
      moods: ['party' as const],
    },
  ];

  const moods = getAvailableMoodsForTracks(scopedTracks, ['relaxed', 'breakup']);
  assert.deepEqual(moods, [
    { mood: 'party', count: 2 },
    { mood: 'romantic', count: 1 },
  ]);
  assert.equal(moods.some((item) => item.mood === 'relaxed' || item.mood === 'breakup'), false);
});

test('shuffleTracksForListener preserves all tracks, randomizes order, and avoids repeating last track at index 0', () => {
  const input = Array.from({ length: 24 }, (_, idx) => ({
    id: `song-${idx + 1}`,
    videoId: `vid${String(idx + 1).padStart(8, '0')}`,
  }));

  const runA = shuffleTracksForListener(input);
  const runB = shuffleTracksForListener(input);
  assert.equal(runA.length, input.length);
  assert.deepEqual(
    [...runA.map((s) => s.id)].sort(),
    [...input.map((s) => s.id)].sort(),
  );
  // Across 24 items (24! permutations), two independent shuffles should not be identical
  assert.notDeepEqual(
    runA.map((s) => s.id),
    runB.map((s) => s.id),
  );

  // Repeating with avoidFirstKey must never place that key at index 0
  for (let i = 0; i < 20; i += 1) {
    const nextCycle = shuffleTracksForListener(input, 'song-1');
    assert.notEqual(nextCycle[0].id, 'song-1');
  }
});

test('filterTracksDynamically strictly keeps selected language before relaxing mood', () => {
  const busTheme = THEME_MAP['bus-driver'];
  const sampleTracks = [
    {
      id: 'p1',
      videoId: 'VNs_cCtdbPc',
      title: 'Brown Munde',
      artist: 'AP Dhillon',
      durationSec: 254,
      durationLabel: '4:14',
      language: 'Punjabi',
      moods: ['party' as const],
    },
    {
      id: 'h1',
      videoId: 'T94PHkuydcw',
      title: 'Kun Faya Kun',
      artist: 'A.R. Rahman',
      durationSec: 470,
      durationLabel: '7:50',
      language: 'Hindi',
      moods: ['relaxed' as const],
    },
  ];

  // User explicitly selected Punjabi + relaxed (no Punjabi relaxed song exists, only Hindi relaxed exists).
  // Must stay strictly in Punjabi rather than leaking Hindi songs!
  const res = filterTracksDynamically(sampleTracks, busTheme.moods, 'Punjabi', 'relaxed');
  assert.equal(res.effectiveLanguage, 'Punjabi');
  assert.ok(res.tracks.every((t) => t.language === 'Punjabi'));
});


