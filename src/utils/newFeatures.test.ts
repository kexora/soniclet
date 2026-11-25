import assert from 'node:assert/strict';
import test from 'node:test';
import { getCopyrightYearRange } from '../pages/info/InfoPages';
import { parseStaticPageFromLocation, parseThemeIdFromLocation, THEMES } from '../pages/routes';
import type { MoodTag, TrackItem } from '../types/radio';
import { getMoodAdjustedPalette, getMoodOverlayTint } from './moodPalette';
import { evaluateNetworkSnapshot } from './networkMonitor';
import { searchSvgArtworks, SVG_ARTWORK_CATALOG } from './svgArtworkLibrary';
import { searchSvgIcons, SVG_ICON_CATALOG } from './svgIconLibrary';
import { getAvailableMoodsForTracks } from './themeEngine';

test('SVG icon library exposes 1,000+ unique searchable theme logos', () => {
  assert.ok(SVG_ICON_CATALOG.length >= 1000, `Expected >= 1000 icons, got ${SVG_ICON_CATALOG.length}`);
  const uniqueIds = new Set(SVG_ICON_CATALOG.map((item) => item.id));
  assert.equal(uniqueIds.size, SVG_ICON_CATALOG.length);

  const musicMatches = searchSvgIcons('music', 'All');
  assert.ok(musicMatches.length > 0);
});

test('SVG artwork library exposes 1,000+ unique searchable background scenes', () => {
  assert.ok(
    SVG_ARTWORK_CATALOG.length >= 1000,
    `Expected >= 1000 artworks, got ${SVG_ARTWORK_CATALOG.length}`,
  );
  const uniqueIds = new Set(SVG_ARTWORK_CATALOG.map((item) => item.id));
  assert.equal(uniqueIds.size, SVG_ARTWORK_CATALOG.length);

  const monsoonMatches = searchSvgArtworks('monsoon', 'All');
  assert.ok(monsoonMatches.length > 0);
});

test('getMoodAdjustedPalette transforms theme colors per mood and preserves base palette on all', () => {
  const basePalette = THEMES[0].palette;
  const resetPalette = getMoodAdjustedPalette(basePalette, 'all');
  assert.deepEqual(resetPalette, basePalette);
  assert.equal(getMoodOverlayTint('all'), null);

  const moods: MoodTag[] = [
    'night-drive',
    'nostalgia',
    'chill',
    'high-energy',
    'morning',
    'focus',
    'desi-hustle',
  ];
  const seenAccents = new Set<string>();
  for (const mood of moods) {
    const adjusted = getMoodAdjustedPalette(basePalette, mood);
    assert.notEqual(adjusted.bg, basePalette.bg, `Expected bg to change for mood ${mood}`);
    assert.notEqual(adjusted.accent, basePalette.accent, `Expected accent to change for mood ${mood}`);
    seenAccents.add(adjusted.accent);
    assert.ok(getMoodOverlayTint(mood), `Expected mood overlay tint for ${mood}`);
  }
  assert.equal(seenAccents.size, moods.length);
});

test('getAvailableMoodsForTracks strictly scopes moods to the active theme', () => {
  const themeMoods: MoodTag[] = ['night-drive', 'nostalgia'];
  const tracks: TrackItem[] = [
    {
      id: 't1',
      videoId: 'aaaaaaaaaaa',
      title: 'Highway Track',
      artist: 'Artist',
      language: 'Hindi',
      durationSec: 210,
      durationLabel: '3:30',
      moods: ['night-drive', 'high-energy', 'focus'],
    },
  ];
  const available = getAvailableMoodsForTracks(tracks, themeMoods);
  assert.deepEqual(
    available.map((item) => item.mood),
    ['night-drive'],
  );
});

test('Static info routes (/about, /contact, /privacy-policy) resolve cleanly without colliding with themes', () => {
  assert.equal(parseStaticPageFromLocation('/about'), 'about');
  assert.equal(parseStaticPageFromLocation('/contact/'), 'contact');
  assert.equal(parseStaticPageFromLocation('/privacy-policy'), 'privacy-policy');
  assert.equal(parseStaticPageFromLocation('/privacy'), 'privacy-policy');
  assert.equal(parseStaticPageFromLocation('/deluxe-salon'), null);

  assert.equal(parseThemeIdFromLocation('/about', ''), null);
  assert.equal(parseThemeIdFromLocation('/contact', ''), null);
  assert.equal(parseThemeIdFromLocation('/privacy-policy', ''), null);
});

test('Copyright year range starts at 2025 and auto-updates with current year', () => {
  const range = getCopyrightYearRange();
  assert.ok(range.startsWith('2025'), `Expected range to start with 2025, got ${range}`);
  const currentYear = Math.max(2025, new Date().getFullYear());
  if (currentYear > 2025) {
    assert.equal(range, `2025–${currentYear}`);
  }
});

test('evaluateNetworkSnapshot accurately classifies offline, slow, and online states', () => {
  assert.equal(evaluateNetworkSnapshot({ onLine: false }).kind, 'offline');
  assert.equal(evaluateNetworkSnapshot({ onLine: true, effectiveType: '2g' }).kind, 'slow');
  assert.equal(evaluateNetworkSnapshot({ onLine: true, effectiveType: 'slow-2g' }).kind, 'slow');
  assert.equal(evaluateNetworkSnapshot({ onLine: true, downlinkMbps: 0.4 }).kind, 'slow');
  assert.equal(evaluateNetworkSnapshot({ onLine: true, rttMs: 900 }).kind, 'slow');
  assert.equal(evaluateNetworkSnapshot({ onLine: true, sustainedBuffering: true }).kind, 'slow');
  assert.equal(
    evaluateNetworkSnapshot({ onLine: true, effectiveType: '4g', downlinkMbps: 12, rttMs: 45 }).kind,
    'online',
  );
});
