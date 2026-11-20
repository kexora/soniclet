import type { ThemePlaylistBucket, TrackItem } from '../../types/radio';

export const CORPORATE_MAJDOOR_PLAYLIST_BUCKETS: ThemePlaylistBucket[] = [
  {
    id: 'corporate-hindi-focus',
    label: 'Hindi · Deep Focus',
    language: 'Hindi',
    mood: 'focus',
    playlistUrl: 'https://music.youtube.com/playlist?list=RDCLAK5uy_lofiHindiFocusBeats2026DemoList01',
    playlistId: 'RDCLAK5uy_lofiHindiFocusBeats2026DemoList01',
    tracks: [
      {
        id: 'cm-1',
        videoId: 'T94PHkuydcw',
        title: 'Kun Faya Kun | Rockstar | A.R. Rahman, Mohit Chauhan',
        artist: 'A.R. Rahman, Javed Ali, Mohit Chauhan',
        durationSec: 472,
        durationLabel: '7:52',
        language: 'Hindi',
        moods: ['focus', 'nostalgia'],
      },
      {
        id: 'cm-3',
        videoId: '2mWaqsC3U7k',
        title: 'Phir Se Ud Chala | Rockstar | Mohit Chauhan',
        artist: 'A.R. Rahman, Mohit Chauhan',
        durationSec: 271,
        durationLabel: '4:31',
        language: 'Hindi',
        moods: ['focus', 'morning'],
      },
      {
        id: 'cm-4',
        videoId: 'fSS_R91Nimw',
        title: 'Iktara | Wake Up Sid | Kavita Seth, Amit Trivedi',
        artist: 'Kavita Seth · Amit Trivedi',
        durationSec: 253,
        durationLabel: '4:13',
        language: 'Hindi',
        moods: ['chill', 'focus'],
      },
    ],
  },
  {
    id: 'corporate-english-focus',
    label: 'English · Deep Focus',
    language: 'English',
    mood: 'focus',
    playlistUrl: 'https://music.youtube.com/playlist?list=RDCLAK5uy_lofiHindiFocusBeats2026DemoList01',
    playlistId: 'RDCLAK5uy_lofiHindiFocusBeats2026DemoList01',
    tracks: [
      {
        id: 'cm-2',
        videoId: '5qap5aO4i9A',
        title: 'Midnight Focus Radio | Beats to Relax & Ship',
        artist: 'Lofi Studio',
        durationSec: 360,
        durationLabel: '6:00',
        language: 'English',
        moods: ['focus', 'chill'],
      },
    ],
  },
];

export const CORPORATE_MAJDOOR_SEED_TRACKS: TrackItem[] =
  CORPORATE_MAJDOOR_PLAYLIST_BUCKETS.flatMap((b) => b.tracks);
