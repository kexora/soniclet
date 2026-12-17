import type { ReactNode } from 'react';

export type SvgIconCategory =
  | 'All'
  | 'Classic'
  | 'Music & Vinyl'
  | 'Indian Instruments'
  | 'Vehicles & Highway'
  | 'Chai & Kitchen'
  | 'Salon & Style'
  | 'City & Work'
  | 'Nature & Weather'
  | 'Stage & Romance'
  | 'Retro & Radio'
  | 'Cosmic & Waves';

export interface SvgIconCatalogEntry {
  id: string;
  name: string;
  category: Exclude<SvgIconCategory, 'All'>;
  tags: string[];
  motifIndex: number;
  frameIndex: number;
  treatmentIndex: number;
  builtInKey?: string;
}

interface MotifDef {
  slug: string;
  label: string;
  category: Exclude<SvgIconCategory, 'All' | 'Classic'>;
  tags: string[];
  render: (color: string, fillOpacity: number) => ReactNode;
}

const ICON_MOTIFS: MotifDef[] = [
  // Music & Vinyl (7)
  {
    slug: 'vinyl-disc',
    label: 'Vinyl Disc',
    category: 'Music & Vinyl',
    tags: ['vinyl', 'record', 'retro', 'music', 'disc', '90s'],
    render: (c, fo) => (
      <>
        <circle cx="12" cy="12" r="6.5" fill={c} fillOpacity={fo} stroke={c} strokeWidth="1.5" />
        <circle cx="12" cy="12" r="3.6" stroke={c} strokeWidth="0.9" strokeOpacity="0.65" />
        <circle cx="12" cy="12" r="1.4" fill={c} />
      </>
    ),
  },
  {
    slug: 'headphones',
    label: 'Studio Headphones',
    category: 'Music & Vinyl',
    tags: ['headphones', 'audio', 'lofi', 'focus', 'listen'],
    render: (c, fo) => (
      <>
        <path d="M6.5 13.5V12a5.5 5.5 0 0 1 11 0v1.5" stroke={c} strokeWidth="1.6" strokeLinecap="round" />
        <rect x="5" y="12.5" width="3" height="5" rx="1.4" fill={c} fillOpacity={fo} stroke={c} strokeWidth="1.4" />
        <rect x="16" y="12.5" width="3" height="5" rx="1.4" fill={c} fillOpacity={fo} stroke={c} strokeWidth="1.4" />
      </>
    ),
  },
  {
    slug: 'music-note',
    label: 'Double Note',
    category: 'Music & Vinyl',
    tags: ['note', 'song', 'melody', 'bollywood', 'tune'],
    render: (c, fo) => (
      <>
        <path d="M9.5 15.5V7.5l7.5-1.5v8" stroke={c} strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="7.8" cy="16" r="1.9" fill={c} fillOpacity={fo + 0.15} stroke={c} strokeWidth="1.4" />
        <circle cx="15.2" cy="14.5" r="1.9" fill={c} fillOpacity={fo + 0.15} stroke={c} strokeWidth="1.4" />
      </>
    ),
  },
  {
    slug: 'equalizer',
    label: 'Equalizer Bars',
    category: 'Music & Vinyl',
    tags: ['eq', 'equalizer', 'bars', 'dj', 'dance', 'party'],
    render: (c) => (
      <>
        <path d="M7 16.5v-5M10.3 16.5v-9M13.7 16.5v-6.5M17 16.5v-8" stroke={c} strokeWidth="1.9" strokeLinecap="round" />
      </>
    ),
  },
  {
    slug: 'microphone',
    label: 'Stage Mic',
    category: 'Music & Vinyl',
    tags: ['mic', 'singer', 'vocal', 'karaoke', 'bollywood'],
    render: (c, fo) => (
      <>
        <rect x="9.5" y="5.5" width="5" height="7.5" rx="2.5" fill={c} fillOpacity={fo} stroke={c} strokeWidth="1.5" />
        <path d="M7.5 11.5a4.5 4.5 0 0 0 9 0M12 16v3M9.5 19h5" stroke={c} strokeWidth="1.5" strokeLinecap="round" />
      </>
    ),
  },
  {
    slug: 'speaker-sub',
    label: 'Bass Speaker',
    category: 'Music & Vinyl',
    tags: ['speaker', 'bass', 'dj', 'bhojpuri', 'dance', 'loud'],
    render: (c, fo) => (
      <>
        <rect x="6.5" y="5" width="11" height="14" rx="2" fill={c} fillOpacity={fo * 0.7} stroke={c} strokeWidth="1.5" />
        <circle cx="12" cy="8.5" r="1.2" fill={c} />
        <circle cx="12" cy="14" r="2.8" fill={c} fillOpacity={fo} stroke={c} strokeWidth="1.4" />
      </>
    ),
  },
  {
    slug: 'guitar',
    label: 'Acoustic Guitar',
    category: 'Music & Vinyl',
    tags: ['guitar', 'indie', 'unplugged', 'romantic', 'acoustic'],
    render: (c, fo) => (
      <>
        <path d="M15.5 6.5l2 2-4.8 4.8a3.2 3.2 0 1 1-2-2l4.8-4.8z" fill={c} fillOpacity={fo} stroke={c} strokeWidth="1.5" strokeLinejoin="round" />
        <circle cx="9.6" cy="14.4" r="1" fill={c} />
      </>
    ),
  },

  // Indian Instruments (6)
  {
    slug: 'dholak-drum',
    label: 'Desi Dholak',
    category: 'Indian Instruments',
    tags: ['dholak', 'bhojpuri', 'folk', 'drum', 'dhol', 'wedding'],
    render: (c, fo) => (
      <>
        <ellipse cx="12" cy="12" rx="6.2" ry="4.4" fill={c} fillOpacity={fo} stroke={c} strokeWidth="1.5" />
        <path d="M8.4 8.2L10.6 15.8L13.4 8.2L15.6 15.8" stroke={c} strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
      </>
    ),
  },
  {
    slug: 'tabla-pair',
    label: 'Classical Tabla',
    category: 'Indian Instruments',
    tags: ['tabla', 'classical', 'ghazal', 'indian', 'sangeet'],
    render: (c, fo) => (
      <>
        <ellipse cx="8.8" cy="11.2" rx="3.1" ry="2.2" fill={c} fillOpacity={fo} stroke={c} strokeWidth="1.4" />
        <path d="M6 11.5c.3 3.5 1.3 5 2.8 5s2.5-1.5 2.8-5" stroke={c} strokeWidth="1.4" />
        <ellipse cx="15.5" cy="12" rx="2.5" ry="1.8" fill={c} fillOpacity={fo} stroke={c} strokeWidth="1.4" />
        <path d="M13.2 12.2c.2 3 1 4.2 2.3 4.2s2.1-1.2 2.3-4.2" stroke={c} strokeWidth="1.4" />
      </>
    ),
  },
  {
    slug: 'bansuri-flute',
    label: 'Bansuri Flute',
    category: 'Indian Instruments',
    tags: ['flute', 'bansuri', 'peace', 'morning', 'devotional', 'krishna'],
    render: (c) => (
      <>
        <path d="M5.5 16.5l13-9" stroke={c} strokeWidth="2.1" strokeLinecap="round" />
        <circle cx="9.2" cy="14" r="0.65" fill="#0c0a09" />
        <circle cx="11.5" cy="12.4" r="0.65" fill="#0c0a09" />
        <circle cx="13.8" cy="10.8" r="0.65" fill="#0c0a09" />
      </>
    ),
  },
  {
    slug: 'sitar',
    label: 'Royal Sitar',
    category: 'Indian Instruments',
    tags: ['sitar', 'classical', 'raga', 'indian', 'melody'],
    render: (c, fo) => (
      <>
        <circle cx="9.2" cy="15.2" r="3.2" fill={c} fillOpacity={fo} stroke={c} strokeWidth="1.5" />
        <path d="M11.6 12.8L17.8 6.5M16 6.2l2 2" stroke={c} strokeWidth="1.6" strokeLinecap="round" />
      </>
    ),
  },
  {
    slug: 'temple-bell',
    label: 'Devotional Bell',
    category: 'Indian Instruments',
    tags: ['bhajan', 'aarti', 'temple', 'morning', 'devotional', 'bell'],
    render: (c, fo) => (
      <>
        <path d="M12 6a4 4 0 0 0-4 4v3.2L6.5 15h11L16 13.2V10a4 4 0 0 0-4-4z" fill={c} fillOpacity={fo} stroke={c} strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M10.5 16.5a1.5 1.5 0 0 0 3 0" stroke={c} strokeWidth="1.4" strokeLinecap="round" />
      </>
    ),
  },
  {
    slug: 'harmonium',
    label: 'Harmonium Keys',
    category: 'Indian Instruments',
    tags: ['harmonium', 'qawwali', 'ghazal', 'folk', 'keys'],
    render: (c, fo) => (
      <>
        <rect x="5.5" y="7.5" width="13" height="9" rx="1.8" fill={c} fillOpacity={fo} stroke={c} strokeWidth="1.5" />
        <path d="M8.5 7.5v5.5M11.5 7.5v5.5M14.5 7.5v5.5M5.5 13h13" stroke={c} strokeWidth="1.2" />
      </>
    ),
  },

  // Vehicles & Highway (5)
  {
    slug: 'highway-bus',
    label: 'NH48 Bus',
    category: 'Vehicles & Highway',
    tags: ['bus', 'driver', 'highway', 'roadtrip', 'night'],
    render: (c, fo) => (
      <>
        <rect x="6" y="6" width="12" height="10.5" rx="2.2" fill={c} fillOpacity={fo} stroke={c} strokeWidth="1.5" />
        <path d="M6 11.5h12M8.5 16.5v2M15.5 16.5v2" stroke={c} strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="8.8" cy="14" r="0.9" fill={c} />
        <circle cx="15.2" cy="14" r="0.9" fill={c} />
      </>
    ),
  },
  {
    slug: 'auto-rickshaw',
    label: 'Desi Auto',
    category: 'Vehicles & Highway',
    tags: ['auto', 'rickshaw', 'street', 'mumbai', 'delhi', 'desi'],
    render: (c, fo) => (
      <>
        <path d="M6.5 15V10.5A3.5 3.5 0 0 1 10 7h4a3.5 3.5 0 0 1 3.5 3.5V15H6.5z" fill={c} fillOpacity={fo} stroke={c} strokeWidth="1.5" />
        <circle cx="9" cy="16.5" r="1.5" stroke={c} strokeWidth="1.4" />
        <circle cx="15" cy="16.5" r="1.5" stroke={c} strokeWidth="1.4" />
      </>
    ),
  },
  {
    slug: 'night-car',
    label: 'Night Drive Car',
    category: 'Vehicles & Highway',
    tags: ['car', 'drive', 'night', 'cruise', 'long drive'],
    render: (c, fo) => (
      <>
        <path d="M5.5 14.5l1.3-3.5A2 2 0 0 1 8.7 9.5h6.6a2 2 0 0 1 1.9 1.5l1.3 3.5v2.2h-13v-2.2z" fill={c} fillOpacity={fo} stroke={c} strokeWidth="1.5" strokeLinejoin="round" />
        <circle cx="8.5" cy="14.2" r="1" fill={c} />
        <circle cx="15.5" cy="14.2" r="1" fill={c} />
      </>
    ),
  },
  {
    slug: 'express-train',
    label: 'Express Train',
    category: 'Vehicles & Highway',
    tags: ['train', 'railway', 'journey', 'travel', 'window'],
    render: (c, fo) => (
      <>
        <rect x="7" y="5.5" width="10" height="11" rx="2.5" fill={c} fillOpacity={fo} stroke={c} strokeWidth="1.5" />
        <path d="M7 11h10M8.5 18.5l1.5-2M15.5 18.5l-1.5-2" stroke={c} strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="9.5" cy="13.8" r="0.9" fill={c} />
        <circle cx="14.5" cy="13.8" r="0.9" fill={c} />
      </>
    ),
  },
  {
    slug: 'highway-road',
    label: 'Open Highway',
    category: 'Vehicles & Highway',
    tags: ['road', 'highway', 'nh48', 'travel', 'drive'],
    render: (c, fo) => (
      <>
        <path d="M9.5 6l-4 12h13l-4-12h-5z" fill={c} fillOpacity={fo} stroke={c} strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M12 8.5v2M12 13v2.5" stroke={c} strokeWidth="1.5" strokeLinecap="round" />
      </>
    ),
  },

  // Chai & Kitchen (4)
  {
    slug: 'cutting-chai',
    label: 'Cutting Chai',
    category: 'Chai & Kitchen',
    tags: ['chai', 'tea', 'tapri', 'morning', 'rain', 'kulhad'],
    render: (c, fo) => (
      <>
        <path d="M7.5 10h9l-1.2 7.5a1.5 1.5 0 0 1-1.5 1.2h-3.6a1.5 1.5 0 0 1-1.5-1.2L7.5 10z" fill={c} fillOpacity={fo} stroke={c} strokeWidth="1.5" />
        <path d="M10 7.2c0-.9.8-1.2.8-2M13.5 7.2c0-.9.8-1.2.8-2" stroke={c} strokeWidth="1.4" strokeLinecap="round" />
      </>
    ),
  },
  {
    slug: 'coffee-mug',
    label: 'Coffee Cup',
    category: 'Chai & Kitchen',
    tags: ['coffee', 'cafe', 'work', 'study', 'lofi', 'morning'],
    render: (c, fo) => (
      <>
        <path d="M6.5 10h8.5v4.8a3.2 3.2 0 0 1-3.2 3.2H9.7a3.2 3.2 0 0 1-3.2-3.2V10z" fill={c} fillOpacity={fo} stroke={c} strokeWidth="1.5" />
        <path d="M15 11h1.5a2 2 0 0 1 0 4H15" stroke={c} strokeWidth="1.5" />
      </>
    ),
  },
  {
    slug: 'cooker-pot',
    label: 'Kitchen Cooker',
    category: 'Chai & Kitchen',
    tags: ['bartan', 'kitchen', 'cooker', 'home', 'morning'],
    render: (c, fo) => (
      <>
        <rect x="6.5" y="10.5" width="9.5" height="6.8" rx="2.2" fill={c} fillOpacity={fo} stroke={c} strokeWidth="1.5" />
        <path d="M5.5 10.5h11.5M16 12h3M11.2 8.2v2.3" stroke={c} strokeWidth="1.5" strokeLinecap="round" />
      </>
    ),
  },
  {
    slug: 'tea-kettle',
    label: 'Chai Kettle',
    category: 'Chai & Kitchen',
    tags: ['kettle', 'chai', 'tapri', 'stall', 'evening'],
    render: (c, fo) => (
      <>
        <path d="M7.5 17l1.3-6.5h6.4L16.5 17H7.5z" fill={c} fillOpacity={fo} stroke={c} strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M9.5 10.5V8.8a2.5 2.5 0 0 1 5 0v1.7M15.8 12.2h2.2" stroke={c} strokeWidth="1.4" strokeLinecap="round" />
      </>
    ),
  },

  // Salon & Style (4)
  {
    slug: 'salon-scissors',
    label: 'Salon Scissors',
    category: 'Salon & Style',
    tags: ['salon', 'barber', 'scissors', '90s', 'trim'],
    render: (c, fo) => (
      <>
        <circle cx="8" cy="8.2" r="2" fill={c} fillOpacity={fo} stroke={c} strokeWidth="1.5" />
        <circle cx="8" cy="15.8" r="2" fill={c} fillOpacity={fo} stroke={c} strokeWidth="1.5" />
        <path d="M9.6 9.4l7.8 6.4M9.6 14.6l7.8-6.4" stroke={c} strokeWidth="1.55" strokeLinecap="round" />
      </>
    ),
  },
  {
    slug: 'vintage-shades',
    label: 'Retro Sunglasses',
    category: 'Salon & Style',
    tags: ['retro', '90s', 'cool', 'swag', 'dance', 'bollywood'],
    render: (c, fo) => (
      <>
        <rect x="5.2" y="9.5" width="5.5" height="4.8" rx="1.8" fill={c} fillOpacity={fo} stroke={c} strokeWidth="1.5" />
        <rect x="13.3" y="9.5" width="5.5" height="4.8" rx="1.8" fill={c} fillOpacity={fo} stroke={c} strokeWidth="1.5" />
        <path d="M10.7 11.4h2.6" stroke={c} strokeWidth="1.5" strokeLinecap="round" />
      </>
    ),
  },
  {
    slug: 'royal-crown',
    label: 'Maharaja Crown',
    category: 'Salon & Style',
    tags: ['king', 'queen', 'royal', 'hits', 'top', 'best'],
    render: (c, fo) => (
      <>
        <path d="M6 16l1.2-7.5 4.8 3.5 4.8-3.5L18 16H6z" fill={c} fillOpacity={fo} stroke={c} strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M6.5 18.2h11" stroke={c} strokeWidth="1.5" strokeLinecap="round" />
      </>
    ),
  },
  {
    slug: 'diamond-gem',
    label: 'Classic Gem',
    category: 'Salon & Style',
    tags: ['diamond', 'gem', 'evergreen', 'gold', 'platinum'],
    render: (c, fo) => (
      <>
        <path d="M8 7h8l2.5 3.8L12 18 5.5 10.8 8 7z" fill={c} fillOpacity={fo} stroke={c} strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M5.5 10.8h13" stroke={c} strokeWidth="1.1" />
      </>
    ),
  },

  // City & Work (4)
  {
    slug: 'laptop-code',
    label: 'Focus Laptop',
    category: 'City & Work',
    tags: ['laptop', 'work', 'corporate', 'coding', 'focus', 'lofi'],
    render: (c, fo) => (
      <>
        <rect x="6" y="7" width="12" height="8" rx="1.5" fill={c} fillOpacity={fo} stroke={c} strokeWidth="1.5" />
        <path d="M4.5 17.5h15" stroke={c} strokeWidth="1.6" strokeLinecap="round" />
      </>
    ),
  },
  {
    slug: 'hard-hat',
    label: 'Mistri Helmet',
    category: 'City & Work',
    tags: ['mistri', 'hustle', 'work', 'helmet', 'site'],
    render: (c, fo) => (
      <>
        <path d="M6.5 14.5a5.5 5.5 0 0 1 11 0H6.5z" fill={c} fillOpacity={fo} stroke={c} strokeWidth="1.5" />
        <path d="M5 14.5h14M12 6.8v2.5" stroke={c} strokeWidth="1.6" strokeLinecap="round" />
      </>
    ),
  },
  {
    slug: 'city-skyline',
    label: 'City Skyline',
    category: 'City & Work',
    tags: ['city', 'urban', 'mumbai', 'night', 'lofi', 'skyline'],
    render: (c, fo) => (
      <>
        <path d="M5.5 18V10h3.5v8M9 18V6.5h5V18M14 18V11.5h4.5V18" fill={c} fillOpacity={fo} stroke={c} strokeWidth="1.4" strokeLinejoin="round" />
      </>
    ),
  },
  {
    slug: 'night-clock',
    label: 'Late Night Clock',
    category: 'City & Work',
    tags: ['clock', 'time', 'midnight', 'late night', 'focus'],
    render: (c, fo) => (
      <>
        <circle cx="12" cy="12" r="6" fill={c} fillOpacity={fo} stroke={c} strokeWidth="1.5" />
        <path d="M12 8.5v3.5l2.5 1.5" stroke={c} strokeWidth="1.5" strokeLinecap="round" />
      </>
    ),
  },

  // Nature & Weather (5)
  {
    slug: 'monsoon-cloud',
    label: 'Monsoon Rain',
    category: 'Nature & Weather',
    tags: ['rain', 'monsoon', 'barish', 'cloud', 'chill', 'romantic'],
    render: (c, fo) => (
      <>
        <path d="M7.5 14h9a2.8 2.8 0 0 0 .3-5.6 4 4 0 0 0-7.7-1A2.7 2.7 0 0 0 7.5 14z" fill={c} fillOpacity={fo} stroke={c} strokeWidth="1.45" />
        <path d="M9 16.5l-.8 2M12.5 16.5l-.8 2M16 16.5l-.8 2" stroke={c} strokeWidth="1.45" strokeLinecap="round" />
      </>
    ),
  },
  {
    slug: 'crescent-moon',
    label: 'Midnight Moon',
    category: 'Nature & Weather',
    tags: ['moon', 'night', 'sleep', 'calm', 'lofi', 'dream'],
    render: (c, fo) => (
      <>
        <path d="M15.8 14.8A5.8 5.8 0 0 1 9.2 8.2a5.8 5.8 0 1 0 6.6 6.6z" fill={c} fillOpacity={fo + 0.08} stroke={c} strokeWidth="1.5" strokeLinejoin="round" />
      </>
    ),
  },
  {
    slug: 'sunrise-sun',
    label: 'Morning Sun',
    category: 'Nature & Weather',
    tags: ['sun', 'morning', 'sunrise', 'fresh', 'bhajan', 'tea'],
    render: (c, fo) => (
      <>
        <circle cx="12" cy="12" r="3.4" fill={c} fillOpacity={fo + 0.08} stroke={c} strokeWidth="1.5" />
        <path d="M12 5.5v1.6M12 16.9v1.6M5.5 12h1.6M16.9 12h1.6M7.4 7.4l1.1 1.1M15.5 15.5l1.1 1.1M16.6 7.4l-1.1 1.1M8.5 15.5l-1.1 1.1" stroke={c} strokeWidth="1.45" strokeLinecap="round" />
      </>
    ),
  },
  {
    slug: 'mountain-peaks',
    label: 'Himalayan Peaks',
    category: 'Nature & Weather',
    tags: ['mountain', 'pahadi', 'travel', 'roadtrip', 'chill'],
    render: (c, fo) => (
      <>
        <path d="M5 17l5-9 3.5 5 2-2.8L19 17H5z" fill={c} fillOpacity={fo} stroke={c} strokeWidth="1.5" strokeLinejoin="round" />
      </>
    ),
  },
  {
    slug: 'ocean-waves',
    label: 'Coastal Waves',
    category: 'Nature & Weather',
    tags: ['ocean', 'beach', 'goa', 'chill', 'waves', 'sunset'],
    render: (c) => (
      <>
        <path d="M5.5 10.5c1.5-1.5 3-1.5 4.5 0s3 1.5 4.5 0 3-1.5 4 0M5.5 14.5c1.5-1.5 3-1.5 4.5 0s3 1.5 4.5 0 3-1.5 4 0" stroke={c} strokeWidth="1.65" strokeLinecap="round" />
      </>
    ),
  },

  // Stage & Romance (4)
  {
    slug: 'heart-beat',
    label: 'Romantic Heart',
    category: 'Stage & Romance',
    tags: ['love', 'romance', 'heart', 'sad', 'bollywood', '90s'],
    render: (c, fo) => (
      <>
        <path d="M12 17.5s-5.8-3.6-5.8-7.4a3.2 3.2 0 0 1 5.8-1.9 3.2 3.2 0 0 1 5.8 1.9c0 3.8-5.8 7.4-5.8 7.4z" fill={c} fillOpacity={fo + 0.1} stroke={c} strokeWidth="1.5" strokeLinejoin="round" />
      </>
    ),
  },
  {
    slug: 'fire-flame',
    label: 'Party Flame',
    category: 'Stage & Romance',
    tags: ['fire', 'banger', 'party', 'energy', 'workout', 'hiphop'],
    render: (c, fo) => (
      <>
        <path d="M12.3 5.5c2.2 2.4 4.2 4.6 4.2 7.2a4.5 4.5 0 0 1-9 0c0-1.9 1.1-3.6 2.2-4.7 0 1.4.8 2.2 1.6 2.2.8 0 1-1.9 1-4.7z" fill={c} fillOpacity={fo + 0.08} stroke={c} strokeWidth="1.5" strokeLinejoin="round" />
      </>
    ),
  },
  {
    slug: 'lightning-bolt',
    label: 'Electric Bolt',
    category: 'Stage & Romance',
    tags: ['bolt', 'electric', 'dance', 'edm', 'energy', 'gym'],
    render: (c, fo) => (
      <>
        <path d="M13 5.5L7.5 13h4l-1 5.5L16.5 11h-4l.5-5.5z" fill={c} fillOpacity={fo + 0.1} stroke={c} strokeWidth="1.5" strokeLinejoin="round" />
      </>
    ),
  },
  {
    slug: 'disco-star',
    label: 'Stage Sparkle',
    category: 'Stage & Romance',
    tags: ['star', 'disco', 'dance', '90s', 'party', 'festival'],
    render: (c, fo) => (
      <>
        <path d="M12 5.5l1.6 4.9 4.9 1.6-4.9 1.6L12 18.5l-1.6-4.9-4.9-1.6 4.9-1.6L12 5.5z" fill={c} fillOpacity={fo + 0.1} stroke={c} strokeWidth="1.45" strokeLinejoin="round" />
      </>
    ),
  },

  // Retro & Radio (3)
  {
    slug: 'transistor-radio',
    label: 'Vintage Radio',
    category: 'Retro & Radio',
    tags: ['radio', 'papa', 'retro', 'kishore', 'rafi', 'classic'],
    render: (c, fo) => (
      <>
        <rect x="5.5" y="9" width="13" height="8.5" rx="2" fill={c} fillOpacity={fo} stroke={c} strokeWidth="1.5" />
        <path d="M8.5 9l6-3.2M13.5 12h3M13.5 14.5h3" stroke={c} strokeWidth="1.45" strokeLinecap="round" />
        <circle cx="9.2" cy="13.3" r="1.8" stroke={c} strokeWidth="1.3" />
      </>
    ),
  },
  {
    slug: 'cassette-tape',
    label: '90s Cassette',
    category: 'Retro & Radio',
    tags: ['cassette', 'tape', '90s', 'mixtape', 'nostalgia', 'retro'],
    render: (c, fo) => (
      <>
        <rect x="5.2" y="7.5" width="13.6" height="9" rx="1.8" fill={c} fillOpacity={fo} stroke={c} strokeWidth="1.5" />
        <circle cx="9.2" cy="12" r="1.5" stroke={c} strokeWidth="1.3" />
        <circle cx="14.8" cy="12" r="1.5" stroke={c} strokeWidth="1.3" />
        <path d="M10.7 12h2.6" stroke={c} strokeWidth="1.2" />
      </>
    ),
  },
  {
    slug: 'boombox',
    label: 'Street Boombox',
    category: 'Retro & Radio',
    tags: ['boombox', 'hiphop', 'rap', 'street', 'dance', 'party'],
    render: (c, fo) => (
      <>
        <rect x="5" y="9" width="14" height="8.5" rx="1.8" fill={c} fillOpacity={fo} stroke={c} strokeWidth="1.5" />
        <path d="M8.5 9V6.8h7V9" stroke={c} strokeWidth="1.4" strokeLinejoin="round" />
        <circle cx="8.8" cy="13.3" r="1.8" stroke={c} strokeWidth="1.3" />
        <circle cx="15.2" cy="13.3" r="1.8" stroke={c} strokeWidth="1.3" />
      </>
    ),
  },

  // Cosmic & Waves (4)
  {
    slug: 'radio-tower',
    label: 'Broadcast Signal',
    category: 'Cosmic & Waves',
    tags: ['signal', 'live', 'broadcast', 'fm', 'radio', 'stream'],
    render: (c) => (
      <>
        <circle cx="12" cy="12" r="1.8" fill={c} />
        <path d="M9 9a4.2 4.2 0 0 0 0 6M15 9a4.2 4.2 0 0 1 0 6M6.5 6.5a7.8 7.8 0 0 0 0 11M17.5 6.5a7.8 7.8 0 0 1 0 11" stroke={c} strokeWidth="1.45" strokeLinecap="round" />
      </>
    ),
  },
  {
    slug: 'sound-wave',
    label: 'Sonic Waveform',
    category: 'Cosmic & Waves',
    tags: ['wave', 'sonic', 'audio', 'pulse', 'ambient'],
    render: (c) => (
      <>
        <path d="M4.5 12h2.2l1.8-4.5 2.4 9 2.4-7.5 1.9 5 1.3-2h3" stroke={c} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </>
    ),
  },
  {
    slug: 'saturn-planet',
    label: 'Cosmic Planet',
    category: 'Cosmic & Waves',
    tags: ['space', 'cosmic', 'ambient', 'chill', 'night', 'dream'],
    render: (c, fo) => (
      <>
        <circle cx="12" cy="12" r="3.6" fill={c} fillOpacity={fo + 0.08} stroke={c} strokeWidth="1.5" />
        <ellipse cx="12" cy="12" rx="7.5" ry="2.4" transform="rotate(-22 12 12)" stroke={c} strokeWidth="1.3" />
      </>
    ),
  },
  {
    slug: 'lotus-bloom',
    label: 'Lotus Calm',
    category: 'Cosmic & Waves',
    tags: ['lotus', 'zen', 'meditation', 'spiritual', 'sufi', 'calm'],
    render: (c, fo) => (
      <>
        <path d="M12 6.5c2 2.4 2.5 5 0 8.5-2.5-3.5-2-6.1 0-8.5z" fill={c} fillOpacity={fo + 0.1} stroke={c} strokeWidth="1.4" />
        <path d="M12 15c-3.5 0-5.8-1.8-6.2-4.8 2.4.3 4.2 1.7 5.2 3.8M12 15c3.5 0 5.8-1.8 6.2-4.8-2.4.3-4.2 1.7-5.2 3.8" stroke={c} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
      </>
    ),
  },
];

const FRAME_STYLES = [
  { key: 'clean', label: 'Clean' },
  { key: 'halo', label: 'Halo Ring' },
  { key: 'badge', label: 'Square Emblem' },
  { key: 'corners', label: 'Studio Frame' },
] as const;

const TREATMENT_STYLES = [
  { key: 'line', label: 'Outline', fillOpacity: 0 },
  { key: 'duotone', label: 'Duotone', fillOpacity: 0.22 },
  { key: 'spark', label: 'Spark', fillOpacity: 0.14 },
  { key: 'orbit', label: 'Orbit', fillOpacity: 0.1 },
  { key: 'pulse', label: 'Pulse', fillOpacity: 0.18 },
  { key: 'crest', label: 'Crest', fillOpacity: 0.26 },
] as const;

export const SVG_ICON_CATEGORIES: readonly SvgIconCategory[] = [
  'All',
  'Classic',
  'Music & Vinyl',
  'Indian Instruments',
  'Vehicles & Highway',
  'Chai & Kitchen',
  'Salon & Style',
  'City & Work',
  'Nature & Weather',
  'Stage & Romance',
  'Retro & Radio',
  'Cosmic & Waves',
] as const;

const BUILTIN_ICON_ENTRIES: SvgIconCatalogEntry[] = [
  { id: 'builtin:salon-and-chill', name: 'Salon & Chill Classic', category: 'Classic', tags: ['salon', 'scissors', 'classic', 'default'], motifIndex: -1, frameIndex: 0, treatmentIndex: 0, builtInKey: 'salon-and-chill' },
  { id: 'builtin:bus-and-safar', name: 'Bus & Safar Classic', category: 'Classic', tags: ['bus', 'safar', 'travel', 'classic'], motifIndex: -1, frameIndex: 0, treatmentIndex: 0, builtInKey: 'bus-and-safar' },
  { id: 'builtin:truck-and-highway', name: 'Truck & Highway Classic', category: 'Classic', tags: ['truck', 'highway', 'travel', 'classic'], motifIndex: -1, frameIndex: 0, treatmentIndex: 0, builtInKey: 'truck-and-highway' },
  { id: 'builtin:shaadi-and-baraat', name: 'Shaadi & Baraat Classic', category: 'Classic', tags: ['shaadi', 'baraat', 'wedding', 'classic'], motifIndex: -1, frameIndex: 0, treatmentIndex: 0, builtInKey: 'shaadi-and-baraat' },
  { id: 'builtin:party-and-dance', name: 'Party & Dance Classic', category: 'Classic', tags: ['party', 'dance', 'disco', 'classic'], motifIndex: -1, frameIndex: 0, treatmentIndex: 0, builtInKey: 'party-and-dance' },
  { id: 'builtin:heartbreak-and-dard', name: 'Heartbreak & Dard Classic', category: 'Classic', tags: ['heartbreak', 'sad', 'dard', 'classic'], motifIndex: -1, frameIndex: 0, treatmentIndex: 0, builtInKey: 'heartbreak-and-dard' },
  { id: 'builtin:pyaar-and-romance', name: 'Pyaar & Romance Classic', category: 'Classic', tags: ['romance', 'love', 'heart', 'classic'], motifIndex: -1, frameIndex: 0, treatmentIndex: 0, builtInKey: 'pyaar-and-romance' },
  { id: 'builtin:90s-and-purane-hits', name: '90s & Purane Hits Classic', category: 'Classic', tags: ['90s', 'cassette', 'retro', 'classic'], motifIndex: -1, frameIndex: 0, treatmentIndex: 0, builtInKey: '90s-and-purane-hits' },
  { id: 'builtin:gym-and-josh', name: 'Gym & Josh Classic', category: 'Classic', tags: ['gym', 'workout', 'dumbbell', 'classic'], motifIndex: -1, frameIndex: 0, treatmentIndex: 0, builtInKey: 'gym-and-josh' },
  { id: 'builtin:desi-and-bhojpuri-tadka', name: 'Desi & Bhojpuri Tadka Classic', category: 'Classic', tags: ['dholak', 'bhojpuri', 'desi', 'classic'], motifIndex: -1, frameIndex: 0, treatmentIndex: 0, builtInKey: 'desi-and-bhojpuri-tadka' },
  { id: 'builtin:radio-waves', name: 'Soniclet Waves Classic', category: 'Classic', tags: ['waves', 'radio', 'default', 'broadcast'], motifIndex: -1, frameIndex: 0, treatmentIndex: 0, builtInKey: 'radio-waves' },
];

// Build 42 motifs × 4 frames × 6 treatments = 1,008 unique library icons + 8 classics = 1,016 total
function buildIconCatalog(): SvgIconCatalogEntry[] {
  const entries: SvgIconCatalogEntry[] = [...BUILTIN_ICON_ENTRIES];
  let seq = 1;

  for (let frameIndex = 0; frameIndex < FRAME_STYLES.length; frameIndex++) {
    for (let treatmentIndex = 0; treatmentIndex < TREATMENT_STYLES.length; treatmentIndex++) {
      for (let motifIndex = 0; motifIndex < ICON_MOTIFS.length; motifIndex++) {
        const motif = ICON_MOTIFS[motifIndex];
        const frame = FRAME_STYLES[frameIndex];
        const treatment = TREATMENT_STYLES[treatmentIndex];
        const id = `svg-${String(seq).padStart(4, '0')}`;
        entries.push({
          id,
          name: `${motif.label} · ${frame.label} ${treatment.label}`,
          category: motif.category,
          tags: [...motif.tags, frame.key, treatment.key, id],
          motifIndex,
          frameIndex,
          treatmentIndex,
        });
        seq += 1;
      }
    }
  }
  return entries;
}

export const SVG_ICON_CATALOG: readonly SvgIconCatalogEntry[] = buildIconCatalog();

const SVG_ICON_BY_ID = new Map<string, SvgIconCatalogEntry>(
  SVG_ICON_CATALOG.map((entry) => [entry.id, entry]),
);

export function getSvgIconEntry(iconId?: string | null): SvgIconCatalogEntry | undefined {
  if (!iconId) return undefined;
  return SVG_ICON_BY_ID.get(iconId);
}

export function searchSvgIcons(
  query: string,
  category: SvgIconCategory = 'All',
): SvgIconCatalogEntry[] {
  const q = query.trim().toLowerCase();
  return SVG_ICON_CATALOG.filter((item) => {
    if (category !== 'All' && item.category !== category) return false;
    if (!q) return true;
    return (
      item.name.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q) ||
      item.id.includes(q) ||
      item.tags.some((t) => t.includes(q))
    );
  });
}

function renderFrameChrome(frameIndex: number, treatmentIndex: number, color: string): ReactNode {
  const dashed = treatmentIndex === 3 ? '2 2' : undefined;
  const strokeOpacity = treatmentIndex === 5 ? 0.85 : 0.42;

  switch (frameIndex) {
    case 1:
      return (
        <circle
          cx="12"
          cy="12"
          r="10.2"
          stroke={color}
          strokeWidth={treatmentIndex === 5 ? '1.35' : '1.05'}
          strokeOpacity={strokeOpacity}
          strokeDasharray={dashed}
        />
      );
    case 2:
      return (
        <rect
          x="2"
          y="2"
          width="20"
          height="20"
          rx="5"
          stroke={color}
          strokeWidth={treatmentIndex === 5 ? '1.35' : '1.05'}
          strokeOpacity={strokeOpacity}
          strokeDasharray={dashed}
        />
      );
    case 3:
      return (
        <path
          d="M2.5 6.5V4.5a2 2 0 0 1 2-2h2M17.5 2.5h2a2 2 0 0 1 2 2v2M21.5 17.5v2a2 2 0 0 1-2 2h-2M6.5 21.5h-2a2 2 0 0 1-2-2v-2"
          stroke={color}
          strokeWidth="1.25"
          strokeOpacity={strokeOpacity + 0.15}
          strokeLinecap="round"
        />
      );
    default:
      return null;
  }
}

function renderTreatmentAccent(treatmentIndex: number, color: string): ReactNode {
  switch (treatmentIndex) {
    case 2:
      return (
        <>
          <circle cx="19.2" cy="4.8" r="1.05" fill={color} fillOpacity="0.85" />
          <circle cx="4.8" cy="19.2" r="0.75" fill={color} fillOpacity="0.55" />
        </>
      );
    case 3:
      return (
        <circle cx="19.5" cy="12" r="0.95" fill={color} fillOpacity="0.75" />
      );
    case 4:
      return (
        <path
          d="M3 10.5v3M21 10.5v3"
          stroke={color}
          strokeWidth="1.25"
          strokeOpacity="0.6"
          strokeLinecap="round"
        />
      );
    case 5:
      return (
        <path
          d="M9 2.2h6M9 21.8h6"
          stroke={color}
          strokeWidth="1.25"
          strokeOpacity="0.65"
          strokeLinecap="round"
        />
      );
    default:
      return null;
  }
}

/**
 * Renders any of the 1,008 library SVGs (ids `svg-0001`..`svg-1008`) at crisp 24x24 resolution.
 * Returns null for built-in keys so ThemeIcon can render its bespoke classic SVG.
 */
export function renderLibrarySvgIcon(
  iconId: string,
  className = 'w-4 h-4',
  color = 'currentColor',
): ReactNode | null {
  const entry = SVG_ICON_BY_ID.get(iconId);
  if (!entry || entry.motifIndex < 0) return null;

  const motif = ICON_MOTIFS[entry.motifIndex];
  const treatment = TREATMENT_STYLES[entry.treatmentIndex];
  if (!motif || !treatment) return null;

  const scale = entry.frameIndex === 0 ? 1 : 0.78;
  const translate = entry.frameIndex === 0 ? 0 : 12 * (1 - scale);

  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      {renderFrameChrome(entry.frameIndex, entry.treatmentIndex, color)}
      {renderTreatmentAccent(entry.treatmentIndex, color)}
      <g transform={`translate(${translate} ${translate}) scale(${scale})`}>
        {motif.render(color, treatment.fillOpacity)}
      </g>
    </svg>
  );
}
