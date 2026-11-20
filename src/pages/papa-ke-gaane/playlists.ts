import type { ThemePlaylistBucket, TrackItem } from '../../types/radio';

export const PAPA_KE_GAANE_PLAYLIST_BUCKETS: ThemePlaylistBucket[] = [
  {
    id: 'papa-hindi-nostalgia',
    label: 'Hindi · Nostalgia',
    language: 'Hindi',
    mood: 'nostalgia',
    playlistUrl: 'https://music.youtube.com/playlist?list=RDCLAK5uy_kP2R9Q8W7E6R5T4Y3U2I1O0P9L8K7J6H5',
    playlistId: 'RDCLAK5uy_kP2R9Q8W7E6R5T4Y3U2I1O0P9L8K7J6H5',
    tracks: [
      {
        id: 'pg-1',
        videoId: 'AMuRRXCuy-4',
        title: 'Pal Pal Dil Ke Paas | Blackmail | Kishore Kumar',
        artist: 'Kishore Kumar · Kalyanji-Anandji',
        durationSec: 328,
        durationLabel: '5:28',
        language: 'Hindi',
        moods: ['nostalgia', 'morning'],
      },
      {
        id: 'pg-2',
        videoId: 'RVeLrwoB_xw',
        title: 'Mere Sapnon Ki Rani | Aradhana | Kishore Kumar',
        artist: 'Kishore Kumar · S.D. Burman',
        durationSec: 299,
        durationLabel: '4:59',
        language: 'Hindi',
        moods: ['nostalgia', 'morning'],
      },
      {
        id: 'pg-3',
        videoId: 'YwcRJbaQkFU',
        title: 'O Mere Dil Ke Chain | Mere Jeevan Saathi | Kishore Kumar',
        artist: 'Kishore Kumar · R.D. Burman',
        durationSec: 274,
        durationLabel: '4:34',
        language: 'Hindi',
        moods: ['nostalgia', 'chill'],
      },
      {
        id: 'pg-4',
        videoId: '69pPYkGiEAQ',
        title: 'Kisi Ki Muskurahaton Pe Ho Nisar | Anari | Mukesh',
        artist: 'Mukesh · Shankar-Jaikishan',
        durationSec: 266,
        durationLabel: '4:26',
        language: 'Hindi',
        moods: ['nostalgia', 'morning'],
      },
    ],
  },
];

export const PAPA_KE_GAANE_SEED_TRACKS: TrackItem[] = PAPA_KE_GAANE_PLAYLIST_BUCKETS.flatMap(
  (b) => b.tracks,
);
