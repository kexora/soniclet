import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractMultiplePlaylistIds,
  extractPlaylistId,
  extractVideoId,
  extractYtInitialDataTracks,
  getAvailableLanguages,
  inferTrackLanguage,
  parseIsoDurationToSeconds,
  parseYouTubeRssFeed,
  resolveEffectiveLanguage,
  splitBulkInputIntoPlaylistsAndVideos,
} from './playlistParser';

test('extractPlaylistId handles YT Music URL, YouTube watch URL, and raw ID', () => {
  assert.equal(
    extractPlaylistId('https://music.youtube.com/playlist?list=PL4fGSI1pDJn5kI81J1fYWK5eZRl1zJ5nM'),
    'PL4fGSI1pDJn5kI81J1fYWK5eZRl1zJ5nM',
  );
  assert.equal(
    extractPlaylistId('https://www.youtube.com/watch?v=BddP6PYo2gs&list=RDCLAK5uy_kLWIr9LvpcW9l8Q0g2H8f4x3Q'),
    'RDCLAK5uy_kLWIr9LvpcW9l8Q0g2H8f4x3Q',
  );
  assert.equal(extractPlaylistId('PL1234567890abcdef'), 'PL1234567890abcdef');
  assert.equal(extractPlaylistId('not-a-valid-url'), null);
  assert.equal(extractPlaylistId('https://example.com/not-a-playlist'), null);
  assert.equal(extractPlaylistId(''), null);
});

test('extractMultiplePlaylistIds extracts and deduplicates multiple playlist URLs and raw IDs', () => {
  const raw = `
    https://youtube.com/playlist?list=PLY_r6rBjTL7E&si=Zl2kPjajr6bGTSk
    https://music.youtube.com/playlist?list=PL4fGSI1pDJn5kI81J1fYWK5eZRl1zJ5nM, PL1234567890abcdef
    https://youtube.com/playlist?list=PLY_r6rBjTL7E
  `;
  assert.deepEqual(extractMultiplePlaylistIds(raw), [
    'PLY_r6rBjTL7E',
    'PL4fGSI1pDJn5kI81J1fYWK5eZRl1zJ5nM',
    'PL1234567890abcdef',
  ]);
});

test('splitBulkInputIntoPlaylistsAndVideos separates playlist URLs from individual video lines', () => {
  const mixed = [
    'https://youtube.com/playlist?list=PLY_r6rBjTL7E&si=abc',
    'https://youtu.be/BddP6PYo2gs',
    'Kesariya | Arijit Singh | https://music.youtube.com/watch?v=sK7riqg2mr4',
    'PL4fGSI1pDJn5kI81J1fYWK5eZRl1zJ5nM',
  ].join('\n');

  const split = splitBulkInputIntoPlaylistsAndVideos(mixed);
  assert.deepEqual(split.playlistIds, ['PLY_r6rBjTL7E', 'PL4fGSI1pDJn5kI81J1fYWK5eZRl1zJ5nM']);
  assert.equal(
    split.remainingText,
    'https://youtu.be/BddP6PYo2gs\nKesariya | Arijit Singh | https://music.youtube.com/watch?v=sK7riqg2mr4',
  );
});

test('extractVideoId handles youtu.be, watch URL, and raw 11-char ID', () => {
  assert.equal(extractVideoId('https://youtu.be/BddP6PYo2gs'), 'BddP6PYo2gs');
  assert.equal(extractVideoId('https://music.youtube.com/watch?v=sK7riqg2mr4&si=abc'), 'sK7riqg2mr4');
  assert.equal(extractVideoId('Umqb9KENgmk'), 'Umqb9KENgmk');
  assert.equal(extractVideoId('invalid'), null);
});

test('parseIsoDurationToSeconds parses ISO 8601 durations', () => {
  assert.equal(parseIsoDurationToSeconds('PT4M12S'), 252);
  assert.equal(parseIsoDurationToSeconds('PT1H2M5S'), 3725);
  assert.equal(parseIsoDurationToSeconds('PT55S'), 55);
});

test('extractYtInitialDataTracks extracts tracks from ytInitialData script payload', () => {
  const mockPayload = {
    metadata: { playlistMetadataRenderer: { title: 'My Highway Vibes' } },
    contents: {
      twoColumnBrowseResultsRenderer: {
        tabs: [
          {
            tabRenderer: {
              content: {
                sectionListRenderer: {
                  contents: [
                    {
                      itemSectionRenderer: {
                        contents: [
                          {
                            playlistVideoListRenderer: {
                              contents: [
                                {
                                  playlistVideoRenderer: {
                                    videoId: 'BddP6PYo2gs',
                                    title: { runs: [{ text: 'Chaahat Na Hoti' }] },
                                    shortBylineText: { runs: [{ text: 'Alka Yagnik' }] },
                                    lengthSeconds: '344',
                                    lengthText: { simpleText: '5:44' },
                                    thumbnail: { thumbnails: [{ url: 'https://i.ytimg.com/vi/BddP6PYo2gs/hqdefault.jpg' }] },
                                  },
                                },
                              ],
                            },
                          },
                        ],
                      },
                    },
                  ],
                },
              },
            },
          },
        ],
      },
    },
  };

  const fakeHtml = `<html><head><script>var ytInitialData = ${JSON.stringify(mockPayload)};</script></head></html>`;
  const result = extractYtInitialDataTracks(fakeHtml);
  assert.equal(result.playlistTitle, 'My Highway Vibes');
  assert.equal(result.tracks.length, 1);
  assert.equal(result.tracks[0].videoId, 'BddP6PYo2gs');
  assert.equal(result.tracks[0].title, 'Chaahat Na Hoti');
  assert.equal(result.tracks[0].artist, 'Alka Yagnik');
  assert.equal(result.tracks[0].durationSec, 344);
  assert.equal(result.tracks[0].language, 'Hindi');
});

test('parseYouTubeRssFeed extracts tracks from XML feed', () => {
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
  <feed xmlns:yt="http://www.youtube.com/xml/schemas/2015" xmlns:media="http://search.yahoo.com/mrss/">
    <title>Late Night Bus Mix</title>
    <entry>
      <yt:videoId>k4yXQkG2s1E</yt:videoId>
      <title>Chaiyya Chaiyya &amp; Beats</title>
      <author><name>Sukhwinder Singh</name></author>
      <media:group><media:thumbnail url="https://i.ytimg.com/vi/k4yXQkG2s1E/hqdefault.jpg" /></media:group>
    </entry>
  </feed>`;
  const result = parseYouTubeRssFeed(xml);
  assert.equal(result.playlistTitle, 'Late Night Bus Mix');
  assert.equal(result.tracks.length, 1);
  assert.equal(result.tracks[0].videoId, 'k4yXQkG2s1E');
  assert.equal(result.tracks[0].title, 'Chaiyya Chaiyya & Beats');
  assert.equal(result.tracks[0].artist, 'Sukhwinder Singh');
});

test('inferTrackLanguage and getAvailableLanguages detect multi-language tracks accurately', () => {
  assert.equal(inferTrackLanguage('Lollipop Lagelu', 'Pawan Singh'), 'Bhojpuri');
  assert.equal(inferTrackLanguage('Brown Munde', 'AP Dhillon'), 'Punjabi');
  assert.equal(inferTrackLanguage('Midnight Focus Radio', 'Lofi Studio'), 'English');
  assert.equal(inferTrackLanguage('Custom Song', 'Artist', 'Marathi'), 'Marathi');

  const multiTracks = [
    { id: '1', videoId: 'a1234567890', title: 'Chaahat', artist: 'Alka Yagnik', durationSec: 200, durationLabel: '3:20', language: 'Hindi' },
    { id: '2', videoId: 'b1234567890', title: 'Brown Munde', artist: 'AP Dhillon', durationSec: 200, durationLabel: '3:20', language: 'Punjabi' },
    { id: '3', videoId: 'c1234567890', title: 'Tum Hi Ho', artist: 'Arijit Singh', durationSec: 200, durationLabel: '3:20', language: 'Hindi' },
  ];
  const langs = getAvailableLanguages(multiTracks);
  assert.deepEqual(langs, [
    { language: 'Hindi', count: 2 },
    { language: 'Punjabi', count: 1 },
  ]);
  assert.equal(resolveEffectiveLanguage(multiTracks, 'punjabi'), 'Punjabi');
  assert.equal(resolveEffectiveLanguage(multiTracks, 'Tamil'), 'all');

  const singleLangTracks = [multiTracks[0], multiTracks[2]];
  assert.equal(resolveEffectiveLanguage(singleLangTracks, 'Hindi'), 'all');
});
