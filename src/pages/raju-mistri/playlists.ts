import type { ThemePlaylistBucket, TrackItem } from '../../types/radio';

export const RAJU_MISTRI_PLAYLIST_BUCKETS: ThemePlaylistBucket[] = [
  {
    id: 'raju-mistri-punjabi-hustle',
    label: 'Punjabi · Desi Hustle',
    language: 'Punjabi',
    mood: 'desi-hustle',
    playlistUrl: 'https://music.youtube.com/playlist?list=RDCLAK5uy_nR5T4V7J8x9L0M1N2P3Q4R5S6T7U8V9W0',
    playlistId: 'RDCLAK5uy_nR5T4V7J8x9L0M1N2P3Q4R5S6T7U8V9W0',
    tracks: [
      {
        id: 'rm-1',
        videoId: 'VNs_cCtdbPc',
        title: 'Brown Munde | AP Dhillon, Gurinder Gill',
        artist: 'AP Dhillon, Gurinder Gill',
        durationSec: 254,
        durationLabel: '4:14',
        language: 'Punjabi',
        moods: ['desi-hustle', 'high-energy'],
      },
      {
        id: 'rm-2',
        videoId: 'k4yXQkG2s1E',
        title: 'Kala Chashma | Baar Baar Dekho | Badshah, Neha Kakkar',
        artist: 'Badshah, Neha Kakkar',
        durationSec: 264,
        durationLabel: '4:24',
        language: 'Punjabi',
        moods: ['high-energy', 'desi-hustle'],
      },
    ],
  },
  {
    id: 'raju-mistri-bhojpuri-energy',
    label: 'Bhojpuri · High Energy',
    language: 'Bhojpuri',
    mood: 'high-energy',
    playlistUrl: 'https://music.youtube.com/playlist?list=RDCLAK5uy_nR5T4V7J8x9L0M1N2P3Q4R5S6T7U8V9W0',
    playlistId: 'RDCLAK5uy_nR5T4V7J8x9L0M1N2P3Q4R5S6T7U8V9W0',
    tracks: [
      {
        id: 'rm-3',
        videoId: 'Gr8G_ldltDE',
        title: 'Lollipop Lagelu | Pawan Singh | Full Bass',
        artist: 'Pawan Singh',
        durationSec: 238,
        durationLabel: '3:58',
        language: 'Bhojpuri',
        moods: ['high-energy', 'desi-hustle'],
      },
    ],
  },
  {
    id: 'raju-mistri-hindi-focus',
    label: 'Hindi · Deep Focus',
    language: 'Hindi',
    mood: 'focus',
    playlistUrl: 'https://music.youtube.com/playlist?list=RDCLAK5uy_nR5T4V7J8x9L0M1N2P3Q4R5S6T7U8V9W0',
    playlistId: 'RDCLAK5uy_nR5T4V7J8x9L0M1N2P3Q4R5S6T7U8V9W0',
    tracks: [
      {
        id: 'rm-4',
        videoId: 'T94PHkuydcw',
        title: 'Kun Faya Kun | Rockstar | A.R. Rahman, Mohit Chauhan',
        artist: 'A.R. Rahman, Javed Ali, Mohit Chauhan',
        durationSec: 472,
        durationLabel: '7:52',
        language: 'Hindi',
        moods: ['focus', 'nostalgia'],
      },
    ],
  },
];

export const RAJU_MISTRI_SEED_TRACKS: TrackItem[] = RAJU_MISTRI_PLAYLIST_BUCKETS.flatMap(
  (b) => b.tracks,
);
