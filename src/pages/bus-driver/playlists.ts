import type { ThemePlaylistBucket, TrackItem } from '../../types/radio';

export const BUS_DRIVER_PLAYLIST_BUCKETS: ThemePlaylistBucket[] = [
  {
    id: 'bus-driver-hindi-night-drive',
    label: 'Hindi · Night Drive',
    language: 'Hindi',
    mood: 'night-drive',
    playlistUrl: 'https://music.youtube.com/playlist?list=PL4fGSI1pDJn5kI81J1fYWK5eZRl1zJ5nM',
    playlistId: 'PL4fGSI1pDJn5kI81J1fYWK5eZRl1zJ5nM',
    tracks: [
      {
        id: 'bd-1',
        videoId: 'jHxKiazJ__w',
        title: 'Chaahat Na Hoti | Alka Yagnik, Vinod Rathod | Chaahat',
        artist: 'Alka Yagnik, Vinod Rathod',
        durationSec: 344,
        durationLabel: '5:44',
        language: 'Hindi',
        moods: ['night-drive', 'nostalgia'],
      },
      {
        id: 'bd-2',
        videoId: 'BddP6PYo2gs',
        title: 'Kesariya | Brahmāstra | Pritam, Arijit Singh',
        artist: 'Arijit Singh · Pritam',
        durationSec: 268,
        durationLabel: '4:28',
        language: 'Hindi',
        moods: ['night-drive', 'chill'],
      },
      {
        id: 'bd-6',
        videoId: 'Umqb9KENgmk',
        title: 'Tum Hi Ho | Aashiqui 2 | Arijit Singh',
        artist: 'Arijit Singh · Mithoon',
        durationSec: 262,
        durationLabel: '4:22',
        language: 'Hindi',
        moods: ['night-drive', 'nostalgia'],
      },
    ],
  },
  {
    id: 'bus-driver-punjabi-high-energy',
    label: 'Punjabi · High Energy',
    language: 'Punjabi',
    mood: 'high-energy',
    playlistUrl: 'https://music.youtube.com/playlist?list=PL4fGSI1pDJn5kI81J1fYWK5eZRl1zJ5nM',
    playlistId: 'PL4fGSI1pDJn5kI81J1fYWK5eZRl1zJ5nM',
    tracks: [
      {
        id: 'bd-3',
        videoId: 'k4yXQkG2s1E',
        title: 'Kala Chashma | Baar Baar Dekho | Badshah, Neha Kakkar',
        artist: 'Badshah, Neha Kakkar',
        durationSec: 264,
        durationLabel: '4:24',
        language: 'Punjabi',
        moods: ['high-energy', 'night-drive'],
      },
      {
        id: 'bd-4',
        videoId: 'VNs_cCtdbPc',
        title: 'Brown Munde | AP Dhillon, Gurinder Gill',
        artist: 'AP Dhillon, Gurinder Gill',
        durationSec: 254,
        durationLabel: '4:14',
        language: 'Punjabi',
        moods: ['night-drive', 'desi-hustle'],
      },
    ],
  },
  {
    id: 'bus-driver-bhojpuri-high-energy',
    label: 'Bhojpuri · High Energy',
    language: 'Bhojpuri',
    mood: 'high-energy',
    playlistUrl: 'https://music.youtube.com/playlist?list=PL4fGSI1pDJn5kI81J1fYWK5eZRl1zJ5nM',
    playlistId: 'PL4fGSI1pDJn5kI81J1fYWK5eZRl1zJ5nM',
    tracks: [
      {
        id: 'bd-5',
        videoId: 'Gr8G_ldltDE',
        title: 'Lollipop Lagelu | Pawan Singh | Highway Mix',
        artist: 'Pawan Singh · Wave Music',
        durationSec: 238,
        durationLabel: '3:58',
        language: 'Bhojpuri',
        moods: ['high-energy', 'desi-hustle'],
      },
    ],
  },
];

export const BUS_DRIVER_SEED_TRACKS: TrackItem[] = BUS_DRIVER_PLAYLIST_BUCKETS.flatMap(
  (b) => b.tracks,
);
