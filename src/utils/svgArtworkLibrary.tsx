import { useId } from 'react';

export type SvgArtworkCategory =
  | 'All'
  | 'Highway & Night'
  | 'Stage & Neon'
  | 'Retro & Radio'
  | 'Chai & Cozy'
  | 'Nature & Monsoon'
  | 'City & Lo-Fi'
  | 'Cosmic & Abstract';

export interface SvgArtworkCatalogEntry {
  id: string;
  name: string;
  category: Exclude<SvgArtworkCategory, 'All'>;
  tags: string[];
  sceneIndex: number;
  paletteIndex: number;
  overlayIndex: number;
}

interface SceneBlueprint {
  slug: string;
  label: string;
  category: Exclude<SvgArtworkCategory, 'All'>;
  tags: string[];
}

const ARTWORK_SCENES: SceneBlueprint[] = [
  { slug: 'highway-horizon', label: 'Highway Horizon', category: 'Highway & Night', tags: ['highway', 'road', 'bus', 'night', 'drive'] },
  { slug: 'neon-stage', label: 'Neon Concert Stage', category: 'Stage & Neon', tags: ['stage', 'party', 'bhojpuri', 'dj', 'bass', 'dance'] },
  { slug: 'monsoon-skyline', label: 'Monsoon City Skyline', category: 'Nature & Monsoon', tags: ['rain', 'monsoon', 'city', 'night', 'romantic'] },
  { slug: 'retro-radio-wall', label: 'Vintage Radio Console', category: 'Retro & Radio', tags: ['radio', 'papa', 'retro', 'classic', 'vintage'] },
  { slug: 'chai-mist-dawn', label: 'Chai Mist Dawn', category: 'Chai & Cozy', tags: ['chai', 'morning', 'kitchen', 'warm', 'sunrise'] },
  { slug: 'lofi-window', label: 'Lo-Fi Study Window', category: 'City & Lo-Fi', tags: ['lofi', 'focus', 'work', 'coding', 'desk', 'moon'] },
  { slug: 'synthwave-grid', label: '90s Synthwave Grid', category: 'Stage & Neon', tags: ['90s', 'dance', 'retro', 'neon', 'grid', 'party'] },
  { slug: 'vinyl-turntable', label: 'Vinyl Turntable Glow', category: 'Retro & Radio', tags: ['vinyl', 'record', 'turntable', 'nostalgia', 'salon'] },
  { slug: 'soundwave-aurora', label: 'Soundwave Aurora', category: 'Cosmic & Abstract', tags: ['wave', 'aurora', 'ambient', 'chill', 'sonic'] },
  { slug: 'festival-lanterns', label: 'Festival Lantern Lights', category: 'Stage & Neon', tags: ['festival', 'marigold', 'diwali', 'celebration', 'desi'] },
  { slug: 'coastal-dusk', label: 'Coastal Palm Dusk', category: 'Nature & Monsoon', tags: ['ocean', 'beach', 'sunset', 'goa', 'chill'] },
  { slug: 'mountain-echo', label: 'Himalayan Echo Ridges', category: 'Nature & Monsoon', tags: ['mountain', 'pahadi', 'mist', 'travel', 'peace'] },
  { slug: 'cosmic-orbit', label: 'Cosmic Orbital Rings', category: 'Cosmic & Abstract', tags: ['space', 'orbit', 'stars', 'ambient', 'sleep'] },
  { slug: 'mandala-pulse', label: 'Sacred Mandala Pulse', category: 'Cosmic & Abstract', tags: ['mandala', 'sufi', 'devotional', 'bhajan', 'classical'] },
  { slug: 'metro-bridge', label: 'Night Metro Bridge', category: 'City & Lo-Fi', tags: ['metro', 'bridge', 'city', 'drive', 'urban'] },
  { slug: 'barber-neon', label: 'Deluxe Salon Neon', category: 'Retro & Radio', tags: ['salon', 'barber', 'mirror', '90s', 'romance'] },
  { slug: 'cassette-deck', label: 'Dual Cassette Deck', category: 'Retro & Radio', tags: ['cassette', 'tape', '90s', 'mixtape', 'retro'] },
  { slug: 'desert-dunes', label: 'Twilight Desert Dunes', category: 'Highway & Night', tags: ['desert', 'dunes', 'folk', 'sunset', 'rajasthani'] },
];

interface ArtPalette {
  key: string;
  label: string;
  skyTop: string;
  skyMid: string;
  ground: string;
  primary: string;
  secondary: string;
}

const ARTWORK_PALETTES: ArtPalette[] = [
  { key: 'amber', label: 'Amber Dusk', skyTop: '#1A1109', skyMid: '#3C2412', ground: '#120B07', primary: '#F59E0B', secondary: '#FDE68A' },
  { key: 'cyan', label: 'Neon Highway', skyTop: '#07111F', skyMid: '#102A43', ground: '#060C16', primary: '#38BDF8', secondary: '#7DD3FC' },
  { key: 'rose', label: 'Stage Rose', skyTop: '#1A0814', skyMid: '#3B112B', ground: '#11060D', primary: '#FB7185', secondary: '#F59E0B' },
  { key: 'emerald', label: 'Monsoon Mint', skyTop: '#081814', skyMid: '#13352B', ground: '#06110E', primary: '#34D399', secondary: '#A7F3D0' },
  { key: 'indigo', label: 'Lo-Fi Indigo', skyTop: '#090B1C', skyMid: '#1C224A', ground: '#070914', primary: '#818CF8', secondary: '#C084FC' },
  { key: 'copper', label: 'Sunset Copper', skyTop: '#1C0D08', skyMid: '#462012', ground: '#130905', primary: '#FB923C', secondary: '#FDBA74' },
  { key: 'gold', label: 'Golden Era', skyTop: '#17130A', skyMid: '#382C13', ground: '#0F0C06', primary: '#EAB308', secondary: '#FEF08A' },
  { key: 'violet', label: 'Velvet Violet', skyTop: '#13091F', skyMid: '#2D154A', ground: '#0C0614', primary: '#C084FC', secondary: '#F472B6' },
];

const ARTWORK_OVERLAYS = [
  { key: 'clean', label: 'Pure' },
  { key: 'stars', label: 'Starfield' },
  { key: 'halos', label: 'Sound Halos' },
  { key: 'rays', label: 'Spotlight Rays' },
  { key: 'bokeh', label: 'Warm Bokeh' },
  { key: 'eq', label: 'Spectrum Bars' },
  { key: 'grid', label: 'Horizon Grid' },
] as const;

export const SVG_ARTWORK_CATEGORIES: readonly SvgArtworkCategory[] = [
  'All',
  'Highway & Night',
  'Stage & Neon',
  'Retro & Radio',
  'Chai & Cozy',
  'Nature & Monsoon',
  'City & Lo-Fi',
  'Cosmic & Abstract',
] as const;

// 18 scenes × 8 palettes × 7 overlays = 1,008 unique ambient SVG backgrounds
function buildArtworkCatalog(): SvgArtworkCatalogEntry[] {
  const list: SvgArtworkCatalogEntry[] = [];
  let seq = 1;

  for (let overlayIndex = 0; overlayIndex < ARTWORK_OVERLAYS.length; overlayIndex++) {
    for (let paletteIndex = 0; paletteIndex < ARTWORK_PALETTES.length; paletteIndex++) {
      for (let sceneIndex = 0; sceneIndex < ARTWORK_SCENES.length; sceneIndex++) {
        const scene = ARTWORK_SCENES[sceneIndex];
        const pal = ARTWORK_PALETTES[paletteIndex];
        const ov = ARTWORK_OVERLAYS[overlayIndex];
        const id = `art-${String(seq).padStart(4, '0')}`;
        list.push({
          id,
          name: `${scene.label} · ${pal.label} (${ov.label})`,
          category: scene.category,
          tags: [...scene.tags, pal.key, ov.key, id],
          sceneIndex,
          paletteIndex,
          overlayIndex,
        });
        seq += 1;
      }
    }
  }
  return list;
}

export const SVG_ARTWORK_CATALOG: readonly SvgArtworkCatalogEntry[] = buildArtworkCatalog();

const ARTWORK_BY_ID = new Map<string, SvgArtworkCatalogEntry>(
  SVG_ARTWORK_CATALOG.map((item) => [item.id, item]),
);

export function getSvgArtworkEntry(presetId?: string | null): SvgArtworkCatalogEntry | undefined {
  if (!presetId) return undefined;
  return ARTWORK_BY_ID.get(presetId);
}

export function searchSvgArtworks(
  query: string,
  category: SvgArtworkCategory = 'All',
): SvgArtworkCatalogEntry[] {
  const q = query.trim().toLowerCase();
  return SVG_ARTWORK_CATALOG.filter((item) => {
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

function renderOverlay(overlayIndex: number, primary: string, secondary: string, isPlaying: boolean) {
  switch (overlayIndex) {
    case 1: // Starfield
      return (
        <g opacity="0.65">
          {[
            [36, 28, 1.3], [92, 44, 1], [148, 22, 1.5], [212, 34, 1.1], [276, 18, 1.4],
            [338, 42, 1.2], [398, 26, 1.5], [64, 72, 0.9], [184, 62, 1.2], [310, 68, 1],
            [412, 74, 1.1], [244, 54, 0.9],
          ].map(([cx, cy, r], i) => (
            <circle key={i} cx={cx} cy={cy} r={r} fill={i % 2 === 0 ? secondary : '#FFFFFF'} opacity={0.45 + (i % 4) * 0.14} />
          ))}
        </g>
      );
    case 2: // Sound Halos
      return (
        <g fill="none">
          <circle cx="220" cy="124" r={isPlaying ? 68 : 64} stroke={primary} strokeOpacity="0.26" strokeWidth="1.2" />
          <circle cx="220" cy="124" r="106" stroke={secondary} strokeOpacity="0.16" strokeWidth="1" strokeDasharray="6 6" />
          <circle cx="220" cy="124" r="148" stroke="#FFFFFF" strokeOpacity="0.08" strokeWidth="0.9" />
        </g>
      );
    case 3: // Spotlight Rays
      return (
        <g opacity={isPlaying ? '0.22' : '0.12'}>
          <polygon points="60,0 190,248 110,248" fill={primary} />
          <polygon points="380,0 330,248 250,248" fill={secondary} />
        </g>
      );
    case 4: // Warm Bokeh
      return (
        <g>
          {[
            [72, 62, 16, 0.14], [142, 46, 10, 0.18], [312, 54, 18, 0.13],
            [374, 88, 12, 0.16], [108, 118, 14, 0.1], [344, 134, 11, 0.12],
          ].map(([cx, cy, r, op], i) => (
            <circle key={i} cx={cx} cy={cy} r={r} fill={i % 2 === 0 ? primary : secondary} opacity={op} />
          ))}
        </g>
      );
    case 5: // Spectrum Bars
      return (
        <g opacity={isPlaying ? '0.32' : '0.18'}>
          {[40, 64, 88, 112, 136, 160, 184, 208, 232, 256, 280, 304, 328, 352, 376, 400].map((x, idx) => {
            const h = 18 + ((idx * 17) % 44);
            return <rect key={x} x={x} y={248 - h} width="10" height={h} rx="3" fill={idx % 2 === 0 ? primary : secondary} />;
          })}
        </g>
      );
    case 6: // Horizon Grid
      return (
        <g stroke={primary} strokeOpacity="0.18" strokeWidth="0.9">
          {[184, 198, 214, 232].map((y) => (
            <line key={y} x1="0" y1={y} x2="440" y2={y} />
          ))}
          {[40, 100, 160, 220, 280, 340, 400].map((x) => (
            <line key={x} x1={220 + (x - 220) * 0.35} y1="176" x2={x} y2="248" />
          ))}
        </g>
      );
    default:
      return null;
  }
}

function renderSceneArchitecture(
  sceneIndex: number,
  pal: ArtPalette,
  isPlaying: boolean,
) {
  const { primary, secondary, ground, skyMid } = pal;

  switch (sceneIndex) {
    case 0: // Highway Horizon
      return (
        <>
          <polygon points="0,162 84,116 168,144 252,110 344,142 440,118 440,176 0,176" fill={ground} opacity="0.88" />
          <rect x="0" y="176" width="440" height="72" fill={ground} />
          <polygon points="184,176 256,176 346,248 94,248" fill="#171413" />
          <line x1="220" y1="180" x2="220" y2="246" stroke={primary} strokeWidth="3.5" strokeDasharray="10 10" />
          <circle cx="220" cy="112" r="28" fill={secondary} opacity="0.22" />
        </>
      );
    case 1: // Neon Concert Stage
      return (
        <>
          <path d="M0,28 Q110,56 220,28 Q330,56 440,28" fill="none" stroke={secondary} strokeWidth="4" strokeDasharray="7 6" opacity="0.65" />
          {[56, 330].map((x) => (
            <g key={x}>
              <rect x={x} y="74" width="54" height="114" rx="8" fill={ground} stroke={primary} strokeWidth="2" />
              <circle cx={x + 27} cy="108" r="14" fill="none" stroke={secondary} strokeWidth="2" />
              <circle cx={x + 27} cy="154" r={isPlaying ? 18 : 16} fill="none" stroke={primary} strokeWidth="2.5" />
            </g>
          ))}
          <rect x="0" y="188" width="440" height="60" fill={ground} />
        </>
      );
    case 2: // Monsoon City Skyline
      return (
        <>
          {[28, 74, 122, 168, 224, 276, 326, 376].map((x, idx) => {
            const h = 64 + ((idx * 29) % 72);
            return (
              <g key={x}>
                <rect x={x} y={182 - h} width="38" height={h} rx="2" fill={ground} stroke={primary} strokeOpacity="0.28" strokeWidth="1" />
                <rect x={x + 8} y={194 - h} width="6" height="6" fill={secondary} opacity="0.45" />
                <rect x={x + 22} y={206 - h} width="6" height="6" fill={primary} opacity="0.5" />
              </g>
            );
          })}
          <rect x="0" y="182" width="440" height="66" fill={ground} />
          <line x1="0" y1="182" x2="440" y2="182" stroke={primary} strokeOpacity="0.45" strokeWidth="1.5" />
        </>
      );
    case 3: // Vintage Radio Console
      return (
        <>
          <line x1="142" y1="74" x2="98" y2="20" stroke={secondary} strokeWidth="2.5" strokeLinecap="round" />
          <rect x="96" y="72" width="248" height="120" rx="14" fill={ground} stroke={primary} strokeWidth="2" />
          {[92, 106, 120, 134, 148, 162].map((y) => (
            <line key={y} x1="118" y1={y} x2="212" y2={y} stroke={primary} strokeOpacity="0.5" strokeWidth="3" strokeLinecap="round" />
          ))}
          <rect x="236" y="88" width="88" height="34" rx="5" fill={secondary} opacity="0.22" stroke={secondary} strokeWidth="1.2" />
          <rect x={isPlaying ? 286 : 268} y="92" width="3" height="26" fill={primary} />
          <circle cx="260" cy="152" r="13" fill="none" stroke={primary} strokeWidth="2" />
          <circle cx="302" cy="152" r="13" fill="none" stroke={secondary} strokeWidth="2" />
        </>
      );
    case 4: // Chai Mist Dawn
      return (
        <>
          <circle cx="220" cy="156" r="56" fill={primary} opacity="0.22" />
          <circle cx="220" cy="156" r="34" fill={secondary} opacity="0.32" />
          <rect x="0" y="176" width="440" height="72" fill={ground} />
          <path d="M188 176l10-48h44l10 48H188z" fill={skyMid} stroke={primary} strokeWidth="2" />
          <path d="M208 116c0-10 8-12 8-22M228 114c0-10 8-12 8-22" stroke={secondary} strokeOpacity="0.65" strokeWidth="2.2" strokeLinecap="round" fill="none" />
        </>
      );
    case 5: // Lo-Fi Study Window
      return (
        <>
          <rect x="74" y="28" width="292" height="134" rx="10" fill={skyMid} fillOpacity="0.45" stroke={primary} strokeOpacity="0.45" strokeWidth="2" />
          <line x1="220" y1="28" x2="220" y2="162" stroke={primary} strokeOpacity="0.35" strokeWidth="2" />
          <circle cx="304" cy="70" r="18" fill={secondary} opacity="0.55" />
          <rect x="0" y="176" width="440" height="72" fill={ground} />
          <rect x="150" y="128" width="140" height="54" rx="6" fill="#0e111a" stroke={primary} strokeWidth="1.8" />
        </>
      );
    case 6: // Synthwave Grid
      return (
        <>
          <circle cx="220" cy="126" r="52" fill={primary} opacity="0.42" />
          {[112, 124, 136, 148, 160].map((y) => (
            <rect key={y} x="164" y={y} width="112" height="4" fill={skyMid} />
          ))}
          <polygon points="0,176 92,118 176,176" fill={ground} />
          <polygon points="264,176 348,112 440,176" fill={ground} />
          <rect x="0" y="176" width="440" height="72" fill={ground} />
          <line x1="0" y1="176" x2="440" y2="176" stroke={primary} strokeWidth="2" />
        </>
      );
    case 7: // Vinyl Turntable Glow
      return (
        <>
          <circle cx="220" cy="128" r="88" fill={ground} stroke={primary} strokeOpacity="0.55" strokeWidth="2" />
          {[72, 56, 40].map((r) => (
            <circle key={r} cx="220" cy="128" r={r} fill="none" stroke={secondary} strokeOpacity="0.22" strokeWidth="1.2" />
          ))}
          <circle cx="220" cy="128" r="22" fill={primary} opacity="0.72" />
          <circle cx="220" cy="128" r="5" fill={ground} />
          <line x1="336" y1="62" x2="278" y2="148" stroke={secondary} strokeWidth="3.5" strokeLinecap="round" />
        </>
      );
    case 8: // Soundwave Aurora
      return (
        <>
          <path d="M0,124 Q110,56 220,124 T440,124" fill="none" stroke={primary} strokeWidth="3" opacity="0.65" />
          <path d="M0,144 Q110,82 220,144 T440,144" fill="none" stroke={secondary} strokeWidth="2.2" opacity="0.48" />
          <path d="M0,164 Q110,108 220,164 T440,164" fill="none" stroke={primary} strokeWidth="1.6" opacity="0.32" />
          <rect x="0" y="196" width="440" height="52" fill={ground} opacity="0.7" />
        </>
      );
    case 9: // Festival Lantern Lights
      return (
        <>
          <path d="M0,34 Q110,74 220,34 Q330,74 440,34" fill="none" stroke={primary} strokeWidth="2.5" opacity="0.6" />
          {[76, 148, 220, 292, 364].map((x, idx) => (
            <g key={x}>
              <line x1={x} y1={idx % 2 === 0 ? 44 : 58} x2={x} y2="96" stroke={secondary} strokeOpacity="0.55" strokeWidth="1.2" />
              <ellipse cx={x} cy="114" rx="16" ry="22" fill={idx % 2 === 0 ? primary : secondary} opacity="0.36" stroke={secondary} strokeWidth="1.5" />
            </g>
          ))}
          <rect x="0" y="194" width="440" height="54" fill={ground} />
        </>
      );
    case 10: // Coastal Palm Dusk
      return (
        <>
          <circle cx="220" cy="146" r="44" fill={secondary} opacity="0.35" />
          <rect x="0" y="164" width="440" height="84" fill={ground} />
          {[178, 194, 212].map((y, idx) => (
            <line key={y} x1={150 + idx * 18} y1={y} x2={290 - idx * 18} y2={y} stroke={primary} strokeOpacity="0.5" strokeWidth="2.5" strokeLinecap="round" />
          ))}
          <path d="M56 248 Q68 176 86 112" stroke={ground} strokeWidth="8" fill="none" />
          <path d="M86 112 Q48 100 32 126 M86 112 Q118 96 142 120 M86 112 Q96 76 124 72" stroke={primary} strokeOpacity="0.45" strokeWidth="3.5" fill="none" strokeLinecap="round" />
        </>
      );
    case 11: // Himalayan Echo Ridges
      return (
        <>
          <polygon points="0,192 78,96 156,162 238,76 324,158 402,92 440,140 440,248 0,248" fill={skyMid} opacity="0.7" />
          <polygon points="0,214 102,134 196,192 292,126 390,194 440,162 440,248 0,248" fill={ground} />
          <circle cx="332" cy="54" r="18" fill={secondary} opacity="0.4" />
        </>
      );
    case 12: // Cosmic Orbital Rings
      return (
        <>
          <circle cx="220" cy="124" r="36" fill={primary} opacity="0.35" stroke={secondary} strokeWidth="1.5" />
          <ellipse cx="220" cy="124" rx="124" ry="40" transform="rotate(-18 220 124)" fill="none" stroke={primary} strokeOpacity="0.55" strokeWidth="1.6" />
          <ellipse cx="220" cy="124" rx="164" ry="56" transform="rotate(14 220 124)" fill="none" stroke={secondary} strokeOpacity="0.3" strokeWidth="1.2" strokeDasharray="5 5" />
          <circle cx="332" cy="88" r="6" fill={secondary} opacity="0.8" />
        </>
      );
    case 13: // Sacred Mandala Pulse
      return (
        <>
          {[32, 58, 86, 118].map((r, idx) => (
            <circle key={r} cx="220" cy="124" r={r} fill="none" stroke={idx % 2 === 0 ? primary : secondary} strokeOpacity={0.5 - idx * 0.09} strokeWidth="1.5" strokeDasharray={idx % 2 === 1 ? '8 6' : undefined} />
          ))}
          {[0, 45, 90, 135].map((deg) => (
            <rect key={deg} x="176" y="80" width="88" height="88" transform={`rotate(${deg} 220 124)`} fill="none" stroke={primary} strokeOpacity="0.22" strokeWidth="1.2" />
          ))}
        </>
      );
    case 14: // Night Metro Bridge
      return (
        <>
          <rect x="0" y="166" width="440" height="82" fill={ground} />
          <line x1="0" y1="152" x2="440" y2="152" stroke={primary} strokeWidth="3" />
          {[116, 324].map((x) => (
            <g key={x}>
              <rect x={x - 6} y="54" width="12" height="114" fill={skyMid} stroke={primary} strokeOpacity="0.5" strokeWidth="1.5" />
              <line x1={x} y1="62" x2={x - 90} y2="152" stroke={secondary} strokeOpacity="0.35" strokeWidth="1.2" />
              <line x1={x} y1="62" x2={x + 90} y2="152" stroke={secondary} strokeOpacity="0.35" strokeWidth="1.2" />
            </g>
          ))}
          <rect x="164" y="136" width="112" height="14" rx="4" fill={secondary} opacity="0.72" />
        </>
      );
    case 15: // Deluxe Salon Neon
      return (
        <>
          <rect x="130" y="34" width="180" height="132" rx="12" fill={ground} stroke={primary} strokeWidth="2.5" />
          {[148, 178, 208, 238, 268, 292].map((bx) => (
            <circle key={bx} cx={bx} cy="34" r="3.8" fill={secondary} opacity="0.85" />
          ))}
          <line x1="154" y1="142" x2="230" y2="54" stroke={primary} strokeOpacity="0.35" strokeWidth="2" />
          <rect x="0" y="182" width="440" height="66" fill={ground} />
        </>
      );
    case 16: // Dual Cassette Deck
      return (
        <>
          <rect x="92" y="54" width="256" height="140" rx="14" fill={ground} stroke={primary} strokeWidth="2.2" />
          <rect x="116" y="76" width="208" height="72" rx="8" fill={skyMid} fillOpacity="0.6" stroke={secondary} strokeOpacity="0.4" strokeWidth="1.4" />
          <circle cx="172" cy="112" r="22" fill={ground} stroke={primary} strokeWidth="2.2" />
          <circle cx="268" cy="112" r="22" fill={ground} stroke={primary} strokeWidth="2.2" />
          <circle cx="172" cy="112" r="7" fill={secondary} />
          <circle cx="268" cy="112" r="7" fill={secondary} />
          <line x1="194" y1="112" x2="246" y2="112" stroke={secondary} strokeWidth="2" />
        </>
      );
    default: // Twilight Desert Dunes
      return (
        <>
          <circle cx="318" cy="64" r="24" fill={secondary} opacity="0.45" />
          <path d="M0,174 Q112,126 226,166 T440,152 L440,248 L0,248 Z" fill={skyMid} opacity="0.82" />
          <path d="M0,198 Q144,154 274,194 T440,180 L440,248 L0,248 Z" fill={ground} />
        </>
      );
  }
}

export function ProceduralSvgArtwork({
  presetId,
  accent,
  isPlaying = false,
  className = 'w-full h-full block',
}: {
  presetId: string;
  accent?: string;
  isPlaying?: boolean;
  className?: string;
}) {
  const uid = useId().replace(/:/g, '');
  const entry = getSvgArtworkEntry(presetId) ?? SVG_ARTWORK_CATALOG[0];
  const basePal = ARTWORK_PALETTES[entry.paletteIndex] ?? ARTWORK_PALETTES[0];
  const pal: ArtPalette = accent
    ? { ...basePal, primary: accent }
    : basePal;

  return (
    <svg
      viewBox="0 0 440 248"
      preserveAspectRatio="xMidYMid slice"
      className={className}
      role="img"
      aria-label={entry.name}
    >
      <defs>
        <linearGradient id={`art-sky-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={pal.skyTop} />
          <stop offset="62%" stopColor={pal.skyMid} />
          <stop offset="100%" stopColor={pal.ground} />
        </linearGradient>
        <radialGradient id={`art-glow-${uid}`} cx="50%" cy="38%" r="62%">
          <stop offset="0%" stopColor={pal.primary} stopOpacity="0.28" />
          <stop offset="100%" stopColor={pal.ground} stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="440" height="248" fill={`url(#art-sky-${uid})`} />
      <rect width="440" height="248" fill={`url(#art-glow-${uid})`} />
      {renderOverlay(entry.overlayIndex, pal.primary, pal.secondary, isPlaying)}
      {renderSceneArchitecture(entry.sceneIndex, pal, isPlaying)}
    </svg>
  );
}
