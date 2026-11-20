import assert from 'node:assert/strict';
import test from 'node:test';
import { THEME_MAP, getThemeRoutePath, parseThemeIdFromLocation } from '../pages/routes';
import {
  buildPlaylistSlotKey,
  resolveThemeEffectivePlaylist,
} from './pagePlaylists';
import type { ThemePagePlaylistConfig } from '../types/radio';

test('parseThemeIdFromLocation resolves canonical URLs and friendly aliases cleanly', () => {
  assert.equal(parseThemeIdFromLocation('/'), null);
  assert.equal(parseThemeIdFromLocation('/deluxe-salon'), 'deluxe-salon');
  assert.equal(parseThemeIdFromLocation('/delux%20saloon'), 'deluxe-salon');
  assert.equal(parseThemeIdFromLocation('/delux-saloon/'), 'deluxe-salon');
  assert.equal(parseThemeIdFromLocation('/bus-driver'), 'bus-driver');
  assert.equal(parseThemeIdFromLocation('/bhojpuri-bangers'), 'bhojpuri-bangers');
  assert.equal(parseThemeIdFromLocation('/bartan-time'), 'bartan-time');
  assert.equal(parseThemeIdFromLocation('/raju-mistri'), 'raju-mistri');
  assert.equal(parseThemeIdFromLocation('/papa-ke-gaane'), 'papa-ke-gaane');
  assert.equal(parseThemeIdFromLocation('/corporate-majdoor'), 'corporate-majdoor');
  assert.equal(parseThemeIdFromLocation('/', '?theme=corporate-majdoor'), 'corporate-majdoor');
  assert.equal(getThemeRoutePath('deluxe-salon'), '/deluxe-salon');
  assert.equal(getThemeRoutePath('raju-mistri', '/soniclet/'), '/soniclet/raju-mistri');
  assert.equal(parseThemeIdFromLocation('/soniclet/raju-mistri', '', '/soniclet/'), 'raju-mistri');
  assert.equal(parseThemeIdFromLocation('/soniclet/', '', '/soniclet/'), null);
});

test('resolveThemeEffectivePlaylist stores and merges Language x Mood custom slots independently per page', () => {
  const deluxe = THEME_MAP['deluxe-salon'];
  const customSlotKey = buildPlaylistSlotKey('Punjabi', 'nostalgia');

  const pageConfig: ThemePagePlaylistConfig = {
    themeId: 'deluxe-salon',
    slots: {
      [customSlotKey]: {
        slotKey: customSlotKey,
        themeId: 'deluxe-salon',
        language: 'Punjabi',
        mood: 'nostalgia',
        playlistUrl: 'https://music.youtube.com/playlist?list=PL_CUSTOM_PUNJABI_NOSTALGIA',
        playlistId: 'PL_CUSTOM_PUNJABI_NOSTALGIA',
        playlistTitle: 'Custom Punjabi Retro',
        tracks: [
          {
            id: 'custom-p1',
            videoId: 'XYZ12345678',
            title: 'Challa | Gurdas Maan',
            artist: 'Gurdas Maan',
            durationSec: 280,
            durationLabel: '4:40',
          },
        ],
      },
    },
  };

  const resolved = resolveThemeEffectivePlaylist(deluxe, pageConfig);
  const customTrack = resolved.tracks.find((t) => t.videoId === 'XYZ12345678');

  assert.ok(customTrack);
  assert.equal(customTrack.language, 'Punjabi');
  assert.ok(customTrack.moods?.includes('nostalgia'));
  // Built-in Hindi tracks from Deluxe Salon's playlists.ts remain intact alongside the new Language x Mood slot
  assert.ok(resolved.tracks.some((t) => t.videoId === 'eKIpHujNdX0'));
});
