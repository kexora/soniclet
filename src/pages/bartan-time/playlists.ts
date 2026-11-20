import type { ThemePlaylistBucket, TrackItem } from '../../types/radio';

export const BARTAN_TIME_PLAYLIST_BUCKETS: ThemePlaylistBucket[] = [
  {
    id: 'bartan-punjabi-morning',
    label: 'Punjabi · Morning Routine',
    language: 'Punjabi',
    mood: 'morning',
    playlistUrl: 'https://music.youtube.com/playlist?list=RDCLAK5uy_m8N7-K4f6Y7B2N3x9Z0q1L5p_wT8mV2cI',
    playlistId: 'RDCLAK5uy_m8N7-K4f6Y7B2N3x9Z0q1L5p_wT8mV2cI',
    tracks: [
      {
        id: 'bt-1',
        videoId: '5Eqb_-j3FDA',
        title: 'Pasoori | Ali Sethi x Shae Gill | Coke Studio',
        artist: 'Ali Sethi, Shae Gill',
        durationSec: 224,
        durationLabel: '3:44',
        language: 'Punjabi',
        moods: ['morning', 'chill'],
      },
    ],
  },
  {
    id: 'bartan-hindi-morning',
    label: 'Hindi · Morning Routine',
    language: 'Hindi',
    mood: 'morning',
    playlistUrl: 'https://music.youtube.com/playlist?list=RDCLAK5uy_m8N7-K4f6Y7B2N3x9Z0q1L5p_wT8mV2cI',
    playlistId: 'RDCLAK5uy_m8N7-K4f6Y7B2N3x9Z0q1L5p_wT8mV2cI',
    tracks: [
      {
        id: 'bt-2',
        videoId: 'fSS_R91Nimw',
        title: 'Iktara | Wake Up Sid | Kavita Seth, Amit Trivedi',
        artist: 'Kavita Seth · Amit Trivedi',
        durationSec: 253,
        durationLabel: '4:13',
        language: 'Hindi',
        moods: ['morning', 'chill'],
      },
      {
        id: 'bt-3',
        videoId: '2mWaqsC3U7k',
        title: 'Phir Se Ud Chala | Rockstar | Mohit Chauhan',
        artist: 'A.R. Rahman, Mohit Chauhan',
        durationSec: 271,
        durationLabel: '4:31',
        language: 'Hindi',
        moods: ['morning', 'focus'],
      },
      {
        id: 'bt-4',
        videoId: 'BBAyRBTfsOU',
        title: 'Vaaste | Dhvani Bhanushali, Nikhil D’Souza',
        artist: 'Dhvani Bhanushali, Tanishk Bagchi',
        durationSec: 196,
        durationLabel: '3:16',
        language: 'Hindi',
        moods: ['morning', 'chill'],
      },
    ],
  },
];

export const BARTAN_TIME_SEED_TRACKS: TrackItem[] = BARTAN_TIME_PLAYLIST_BUCKETS.flatMap(
  (b) => b.tracks,
);
