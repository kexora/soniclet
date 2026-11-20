import type { ThemePlaylistBucket, TrackItem } from '../../types/radio';

export const DELUXE_SALON_PLAYLIST_BUCKETS: ThemePlaylistBucket[] = [
  {
    id: 'deluxe-salon-hindi-chill',
    label: 'Hindi · Chill & Grooming',
    language: 'Hindi',
    mood: 'chill',
    playlistUrl: 'https://music.youtube.com/playlist?list=RDCLAK5uy_kLWIr9LvpcW9l8Q0g2H8f4x3Q_xZ-0vY8',
    playlistId: 'RDCLAK5uy_kLWIr9LvpcW9l8Q0g2H8f4x3Q_xZ-0vY8',
    tracks: [
      {
        id: 'ds-1',
        videoId: 'eKIpHujNdX0',
        title: 'Do Dil Mil Rahe Hain | Pardes | Kumar Sanu',
        artist: 'Kumar Sanu · Nadeem-Shravan',
        durationSec: 392,
        durationLabel: '6:32',
        language: 'Hindi',
        moods: ['nostalgia', 'chill'],
      },
      {
        id: 'ds-2',
        videoId: 'SBfPs-PMGTA',
        title: 'Pehla Nasha | Jo Jeeta Wohi Sikandar | Udit Narayan',
        artist: 'Udit Narayan, Sadhana Sargam',
        durationSec: 291,
        durationLabel: '4:51',
        language: 'Hindi',
        moods: ['nostalgia', 'chill'],
      },
      {
        id: 'ds-3',
        videoId: 'hoNb6HuNmU0',
        title: 'Khairiyat | Chhichhore | Arijit Singh',
        artist: 'Arijit Singh · Pritam',
        durationSec: 270,
        durationLabel: '4:30',
        language: 'Hindi',
        moods: ['chill', 'night-drive'],
      },
    ],
  },
  {
    id: 'deluxe-salon-punjabi-chill',
    label: 'Punjabi · Chill & Grooming',
    language: 'Punjabi',
    mood: 'chill',
    playlistUrl: 'https://music.youtube.com/playlist?list=RDCLAK5uy_kLWIr9LvpcW9l8Q0g2H8f4x3Q_xZ-0vY8',
    playlistId: 'RDCLAK5uy_kLWIr9LvpcW9l8Q0g2H8f4x3Q_xZ-0vY8',
    tracks: [
      {
        id: 'ds-4',
        videoId: '5Eqb_-j3FDA',
        title: 'Pasoori | Ali Sethi x Shae Gill | Coke Studio',
        artist: 'Ali Sethi, Shae Gill',
        durationSec: 224,
        durationLabel: '3:44',
        language: 'Punjabi',
        moods: ['chill', 'morning'],
      },
    ],
  },
];

export const DELUXE_SALON_SEED_TRACKS: TrackItem[] = DELUXE_SALON_PLAYLIST_BUCKETS.flatMap(
  (b) => b.tracks,
);
