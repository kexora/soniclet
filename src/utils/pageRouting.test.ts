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
  assert.equal(parseThemeIdFromLocation('/salon-and-chill'), 'salon-and-chill');
  assert.equal(parseThemeIdFromLocation('/salon%20&%20chill'), 'salon-and-chill');
  assert.equal(parseThemeIdFromLocation('/salon-chill/'), 'salon-and-chill');
  assert.equal(parseThemeIdFromLocation('/bus-and-safar'), 'bus-and-safar');
  assert.equal(parseThemeIdFromLocation('/truck-and-highway'), 'truck-and-highway');
  assert.equal(parseThemeIdFromLocation('/shaadi-and-baraat'), 'shaadi-and-baraat');
  assert.equal(parseThemeIdFromLocation('/party-and-dance'), 'party-and-dance');
  assert.equal(parseThemeIdFromLocation('/heartbreak-and-dard'), 'heartbreak-and-dard');
  assert.equal(parseThemeIdFromLocation('/pyaar-and-romance'), 'pyaar-and-romance');
  assert.equal(parseThemeIdFromLocation('/90s-and-purane-hits'), '90s-and-purane-hits');
  assert.equal(parseThemeIdFromLocation('/gym-and-josh'), 'gym-and-josh');
  assert.equal(parseThemeIdFromLocation('/desi-and-bhojpuri-tadka'), 'desi-and-bhojpuri-tadka');
  assert.equal(parseThemeIdFromLocation('/', '?theme=desi-and-bhojpuri-tadka'), 'desi-and-bhojpuri-tadka');
  assert.equal(getThemeRoutePath('salon-and-chill'), '/salon-and-chill');
  assert.equal(getThemeRoutePath('gym-and-josh', '/soniclet/'), '/soniclet/gym-and-josh');
  assert.equal(parseThemeIdFromLocation('/soniclet/gym-and-josh', '', '/soniclet/'), 'gym-and-josh');
  assert.equal(parseThemeIdFromLocation('/soniclet/', '', '/soniclet/'), null);
});

test('resolveThemeEffectivePlaylist stores and merges Language x Mood custom slots independently per page', () => {
  const salon = THEME_MAP['salon-and-chill'];
  const customSlotKey = buildPlaylistSlotKey('Punjabi', 'romantic');

  const pageConfig: ThemePagePlaylistConfig = {
    themeId: 'salon-and-chill',
    slots: {
      [customSlotKey]: {
        slotKey: customSlotKey,
        themeId: 'salon-and-chill',
        language: 'Punjabi',
        mood: 'romantic',
        playlistUrl: 'https://music.youtube.com/playlist?list=PL_CUSTOM_PUNJABI_ROMANTIC',
        playlistId: 'PL_CUSTOM_PUNJABI_ROMANTIC',
        playlistTitle: 'Custom Punjabi Romantic',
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

  const resolved = resolveThemeEffectivePlaylist(salon, pageConfig);
  const customTrack = resolved.tracks.find((t) => t.videoId === 'XYZ12345678');

  assert.ok(customTrack);
  assert.equal(customTrack.language, 'Punjabi');
  assert.ok(customTrack.moods?.includes('romantic'));
  // Embedded playlists have been removed, so only the custom slot track is present
  assert.equal(resolved.tracks.length, 1);
});
