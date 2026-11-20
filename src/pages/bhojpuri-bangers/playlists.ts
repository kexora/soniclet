import type { ThemePlaylistBucket, TrackItem } from '../../types/radio';

export const BHOJPURI_PLAYLIST_BUCKETS: ThemePlaylistBucket[] = [
  {
    id: 'bhojpuri-high-energy',
    label: 'Bhojpuri · High Energy',
    language: 'Bhojpuri',
    mood: 'high-energy',
    playlistUrl: 'https://music.youtube.com/playlist?list=RDCLAK5uy_n9Fbdw7e6ap-98_A-8JYBmPv64v-Uaq1g',
    playlistId: 'RDCLAK5uy_n9Fbdw7e6ap-98_A-8JYBmPv64v-Uaq1g',
    tracks: [
      {
        id: 'bb-1',
        videoId: 'Gr8G_ldltDE',
        title: 'Lollipop Lagelu | Pawan Singh | Superhit Bhojpuri',
        artist: 'Pawan Singh · Wave Music',
        durationSec: 238,
        durationLabel: '3:58',
        language: 'Bhojpuri',
        moods: ['high-energy', 'desi-hustle'],
      },
      {
        id: 'bb-2',
        videoId: 'cQM55aOrZCg',
        title: 'Raja Ji Ke Dilwa | Pawan Singh, Shivani Singh',
        artist: 'Pawan Singh, Shivani Singh',
        durationSec: 215,
        durationLabel: '3:35',
        language: 'Bhojpuri',
        moods: ['high-energy', 'desi-hustle'],
      },
      {
        id: 'bb-3',
        videoId: '4jJqpBGZrzI',
        title: 'Theek Hai (Nun Roti Khayenge) | Khesari Lal Yadav',
        artist: 'Khesari Lal Yadav',
        durationSec: 245,
        durationLabel: '4:05',
        language: 'Bhojpuri',
        moods: ['high-energy', 'desi-hustle'],
      },
    ],
  },
];

export const BHOJPURI_SEED_TRACKS: TrackItem[] = BHOJPURI_PLAYLIST_BUCKETS.flatMap(
  (b) => b.tracks,
);
