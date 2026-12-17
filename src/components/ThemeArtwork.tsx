import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { ArtworkMode, ThemeId } from '../types/radio';
import { ProceduralSvgArtwork } from '../utils/svgArtworkLibrary';

interface ThemeArtworkProps {
  themeId: ThemeId;
  isPlaying: boolean;
  accent: string;
  variant?: 'background' | 'card';
  artworkMode?: ArtworkMode;
  artworkPresetId?: string;
  artworkUrl?: string;
  moodTint?: string | null;
}

const BUILTIN_ARTWORK_IDS = new Set([
  'salon-and-chill',
  'bus-and-safar',
  'truck-and-highway',
  'shaadi-and-baraat',
  'party-and-dance',
  'heartbreak-and-dard',
  'pyaar-and-romance',
  '90s-and-purane-hits',
  'gym-and-josh',
  'desi-and-bhojpuri-tadka',
]);

function CustomStationScene({ accent, isPlaying }: { accent: string; isPlaying: boolean }) {
  return (
    <svg
      viewBox="0 0 440 248"
      preserveAspectRatio="xMidYMid slice"
      className="w-full h-full block"
      role="img"
      aria-label="Custom Soniclet radio station ambience"
    >
      <defs>
        <radialGradient id="custom-ambient-glow" cx="50%" cy="38%" r="65%">
          <stop offset="0%" stopColor={accent} stopOpacity="0.34" />
          <stop offset="55%" stopColor="#14110f" stopOpacity="0.88" />
          <stop offset="100%" stopColor="#090807" stopOpacity="1" />
        </radialGradient>
      </defs>
      <rect width="440" height="248" fill="#0c0a09" />
      <rect width="440" height="248" fill="url(#custom-ambient-glow)" />
      <circle
        cx="220"
        cy="128"
        r="74"
        fill="none"
        stroke={accent}
        strokeOpacity={isPlaying ? '0.28' : '0.16'}
        strokeWidth="1.2"
      />
      <circle
        cx="220"
        cy="128"
        r="112"
        fill="none"
        stroke={accent}
        strokeOpacity="0.12"
        strokeWidth="1"
      />
      <circle
        cx="220"
        cy="128"
        r="152"
        fill="none"
        stroke="#ffffff"
        strokeOpacity="0.06"
        strokeWidth="0.9"
      />
      <rect x="0" y="198" width="440" height="50" fill="#090807" fillOpacity="0.65" />
    </svg>
  );
}

function ArtworkSceneById({
  themeId,
  isPlaying,
  accent,
  artworkMode = 'default',
  artworkPresetId,
  artworkUrl,
}: {
  themeId: ThemeId;
  isPlaying: boolean;
  accent: string;
  artworkMode?: ArtworkMode;
  artworkPresetId?: string;
  artworkUrl?: string;
}) {
  const [mediaError, setMediaError] = useState(false);

  useEffect(() => {
    setMediaError(false);
  }, [artworkMode, artworkUrl, artworkPresetId, themeId]);

  const safeHttpsUrl =
    artworkUrl && /^https:\/\/.+$/i.test(artworkUrl.trim()) ? artworkUrl.trim() : null;

  if (artworkMode === 'image' && safeHttpsUrl && !mediaError) {
    return (
      <img
        src={safeHttpsUrl}
        alt=""
        loading="eager"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setMediaError(true)}
        className="w-full h-full object-cover block"
      />
    );
  }

  if (artworkMode === 'video' && safeHttpsUrl && !mediaError) {
    return (
      <video
        src={safeHttpsUrl}
        autoPlay
        loop
        muted
        playsInline
        preload="metadata"
        onError={() => setMediaError(true)}
        className="w-full h-full object-cover block"
      />
    );
  }

  if (artworkMode === 'svg' && artworkPresetId) {
    return (
      <ProceduralSvgArtwork
        presetId={artworkPresetId}
        accent={accent}
        isPlaying={isPlaying}
      />
    );
  }

  if (!BUILTIN_ARTWORK_IDS.has(themeId)) {
    return <CustomStationScene accent={accent} isPlaying={isPlaying} />;
  }

  return (
    <>
      {themeId === 'salon-and-chill' && <SalonChillScene isPlaying={isPlaying} />}
      {themeId === 'bus-and-safar' && <BusSafarScene isPlaying={isPlaying} />}
      {themeId === 'truck-and-highway' && <TruckHighwayScene isPlaying={isPlaying} />}
      {themeId === 'shaadi-and-baraat' && <ShaadiBaraatScene isPlaying={isPlaying} />}
      {themeId === 'party-and-dance' && <PartyDanceScene isPlaying={isPlaying} />}
      {themeId === 'heartbreak-and-dard' && <HeartbreakDardScene isPlaying={isPlaying} />}
      {themeId === 'pyaar-and-romance' && <PyaarRomanceScene isPlaying={isPlaying} />}
      {themeId === '90s-and-purane-hits' && <PuraneHitsScene isPlaying={isPlaying} />}
      {themeId === 'gym-and-josh' && <GymJoshScene isPlaying={isPlaying} />}
      {themeId === 'desi-and-bhojpuri-tadka' && <DesiBhojpuriScene isPlaying={isPlaying} />}
    </>
  );
}

export function ThemeArtwork({
  themeId,
  isPlaying,
  accent,
  variant = 'background',
  artworkMode = 'default',
  artworkPresetId,
  artworkUrl,
  moodTint,
}: ThemeArtworkProps) {
  const isBg = variant === 'background';
  const sceneKey = `${themeId}:${artworkMode}:${artworkPresetId ?? ''}:${artworkUrl ?? ''}`;

  return (
    <div
      className={
        isBg
          ? 'fixed inset-0 w-full h-full overflow-hidden pointer-events-none select-none z-0'
          : 'relative mx-auto w-full max-w-[440px] aspect-[16/9] rounded-xl overflow-hidden shadow-2xl border transition-colors duration-500'
      }
      style={isBg ? undefined : { borderColor: 'rgba(255,255,255,0.08)' }}
      data-testid={`artwork-${themeId}`}
    >
      {isBg ? (
        <AnimatePresence mode="sync" initial={false}>
          <motion.div
            key={sceneKey}
            initial={{ opacity: 0, scale: 1.08, filter: 'blur(28px)' }}
            animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
            exit={{ opacity: 0, scale: 0.96, filter: 'blur(24px)' }}
            transition={{ duration: 0.78, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-0 w-full h-full will-change-[opacity,transform,filter]"
          >
            <ArtworkSceneById
              themeId={themeId}
              isPlaying={isPlaying}
              accent={accent}
              artworkMode={artworkMode}
              artworkPresetId={artworkPresetId}
              artworkUrl={artworkUrl}
            />
          </motion.div>
        </AnimatePresence>
      ) : (
        <ArtworkSceneById
          themeId={themeId}
          isPlaying={isPlaying}
          accent={accent}
          artworkMode={artworkMode}
          artworkPresetId={artworkPresetId}
          artworkUrl={artworkUrl}
        />
      )}

      {/* Dynamic mood-reactive ambient color wash */}
      {isBg && moodTint && (
        <div
          className="absolute inset-0 transition-all duration-700 ease-out"
          style={{
            background: `radial-gradient(ellipse at 50% 34%, ${moodTint} 0%, rgba(0,0,0,0.22) 72%)`,
            mixBlendMode: 'color',
          }}
          aria-hidden="true"
        />
      )}

      {/* Measured contrast scrim + ambient light bloom behind TopBar & Music Bar for rich glassmorphism refraction */}
      {isBg && (
        <>
          <div
            className="absolute inset-0 bg-gradient-to-b from-black/38 via-black/32 to-black/52"
            aria-hidden="true"
          />
          <div
            className="absolute inset-0 transition-all duration-700"
            style={{
              background: `
                radial-gradient(ellipse 75% 28% at 50% 4%, ${accent}38 0%, transparent 72%),
                radial-gradient(ellipse 80% 34% at 50% 92%, ${accent}42 0%, transparent 74%),
                ${
                  moodTint
                    ? `radial-gradient(ellipse at 50% 34%, ${moodTint} 0%, rgba(0,0,0,0.18) 72%)`
                    : 'radial-gradient(ellipse at 50% 44%, rgba(0,0,0,0.28) 0%, rgba(0,0,0,0.05) 72%)'
                }
              `,
            }}
            aria-hidden="true"
          />
        </>
      )}

      {/* Subtle equalizer pulse in corner (hidden on compact mobile background so bottom music bar stays clean) */}
      <div
        className={`absolute ${isBg ? 'hidden sm:flex bottom-4 right-5' : 'flex bottom-2.5 right-3'} items-end gap-0.5 h-3.5 px-1.5 py-0.5 rounded bg-black/45 backdrop-blur-xs`}
        aria-hidden="true"
      >
        {[0, 1, 2, 3].map((bar) => (
          <span
            key={bar}
            className="w-0.5 rounded-full origin-bottom transition-all duration-500"
            style={{
              height: '100%',
              backgroundColor: accent,
              animation: isPlaying ? `eq-bar ${0.55 + bar * 0.14}s ease-in-out infinite` : 'none',
              transform: isPlaying ? undefined : 'scaleY(0.28)',
            }}
          />
        ))}
      </div>
    </div>
  );
}

function SalonChillScene({ isPlaying }: { isPlaying: boolean }) {
  return (
    <svg viewBox="0 0 440 248" preserveAspectRatio="xMidYMid slice" className="w-full h-full block" role="img" aria-label="Salon mirror lights and chill lounge ambience">
      <rect width="440" height="248" fill="#0f181f" />
      <rect x="0" y="182" width="440" height="66" fill="#091015" />
      {[40, 90, 140, 190, 240, 290, 340, 390].map((x) => (
        <line key={x} x1={x} y1="182" x2={x - 16} y2="248" stroke="#1e293b" strokeWidth="1" />
      ))}
      <rect x="130" y="26" width="180" height="128" rx="10" fill="#1e293b" stroke="#38bdf8" strokeWidth="3" />
      <rect x="140" y="36" width="160" height="108" rx="6" fill="#0f172a" />
      <line x1="154" y1="130" x2="224" y2="48" stroke="#38bdf8" strokeWidth="2" opacity="0.25" />
      <line x1="176" y1="134" x2="254" y2="48" stroke="#38bdf8" strokeWidth="1.5" opacity="0.18" />
      {[145, 175, 205, 235, 265, 295].map((bx) => (
        <circle key={bx} cx={bx} cy="26" r="4" fill={isPlaying ? '#fde68a' : '#94a3b8'} />
      ))}
      <rect x="70" y="54" width="22" height="92" rx="11" fill="#f8fafc" stroke="#38bdf8" strokeWidth="2" />
      <path d="M72 72 L90 90 M72 96 L90 114 M72 120 L90 138" stroke="#ef4444" strokeWidth="6" />
      <path d="M72 60 L90 78 M72 84 L90 102 M72 108 L90 126" stroke="#0284c7" strokeWidth="6" />
      <rect x="192" y="136" width="56" height="44" rx="8" fill="#0284c7" />
      <rect x="184" y="164" width="72" height="16" rx="5" fill="#0369a1" />
      <rect x="214" y="180" width="12" height="26" fill="#64748b" />
      <ellipse cx="220" cy="208" rx="34" ry="7" fill="#475569" />
      <circle cx="348" cy="146" r="18" fill="#16232e" stroke="#38bdf8" strokeWidth="1.5" />
      <path d="M342 140 L355 153 M355 140 L342 153" stroke="#38bdf8" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

function BusSafarScene({ isPlaying }: { isPlaying: boolean }) {
  return (
    <svg viewBox="0 0 440 248" preserveAspectRatio="xMidYMid slice" className="w-full h-full block" role="img" aria-label="Colorful Indian travel bus cruising along scenic roadway">
      <defs>
        <linearGradient id="safar-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1b130e" />
          <stop offset="55%" stopColor="#3c2a1e" />
          <stop offset="100%" stopColor="#261a13" />
        </linearGradient>
        <linearGradient id="safar-beam" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#fde68a" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#fde68a" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width="440" height="248" fill="url(#safar-sky)" />
      <polygon points="0,38 75,20 155,44 245,16 340,40 440,22 440,80 0,80" fill="#2c2019" opacity="0.7" />
      <polygon points="0,162 65,118 140,145 210,112 290,142 365,114 440,148 440,175 0,175" fill="#241913" />
      <rect x="0" y="175" width="440" height="73" fill="#1b1512" />
      <line x1="0" y1="176" x2="440" y2="176" stroke="#6b5039" strokeWidth="2" />
      <g className={isPlaying ? 'animate-dash-scroll' : ''}>
        {[0, 64, 128, 192, 256, 320, 384, 448].map((x) => (
          <rect key={x} x={x} y="206" width="32" height="4" rx="2" fill="#f59e0b" opacity="0.8" />
        ))}
      </g>
      <polygon points="328,162 438,144 438,200 328,176" fill="url(#safar-beam)" />
      <g className={isPlaying ? 'animate-gentle-bob' : ''}>
        <rect x="108" y="80" width="222" height="96" rx="8" fill="#ea580c" />
        <polygon points="108,80 185,80 155,176 108,176" fill="#dc2626" />
        <polygon points="185,80 262,80 230,176 155,176" fill="#0284c7" />
        <polygon points="262,80 330,80 330,176 230,176" fill="#f59e0b" />
        <rect x="108" y="138" width="222" height="12" fill="#0f766e" />
        {[122, 152, 182, 212, 242, 272].map((wx, i) => (
          <rect key={wx} x={wx} y="94" width="24" height="32" rx="3" fill={i % 2 === 0 ? '#334155' : '#1e293b'} stroke="#fef3c7" strokeWidth="1.5" />
        ))}
        <rect x="302" y="94" width="24" height="38" rx="3" fill="#0f172a" stroke="#fef3c7" strokeWidth="1.5" />
        <circle cx="326" cy="164" r="5.5" fill="#fef08a" />
        {[154, 286].map((cx) => (
          <g key={cx}>
            <circle cx={cx} cy="178" r="18" fill="#09090b" />
            <circle cx={cx} cy="178" r="10" fill="#475569" />
            <circle cx={cx} cy="178" r="4" fill="#f59e0b" />
          </g>
        ))}
      </g>
    </svg>
  );
}

function TruckHighwayScene({ isPlaying }: { isPlaying: boolean }) {
  return (
    <svg viewBox="0 0 440 248" preserveAspectRatio="xMidYMid slice" className="w-full h-full block" role="img" aria-label="Decorated Indian highway truck rolling along national highway at night">
      <defs>
        <linearGradient id="hwy-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#170a08" />
          <stop offset="100%" stopColor="#3b1910" />
        </linearGradient>
      </defs>
      <rect width="440" height="248" fill="url(#hwy-sky)" />
      <circle cx="72" cy="56" r="18" fill="#fb923c" opacity="0.22" />
      <rect x="0" y="176" width="440" height="72" fill="#130b09" />
      <g className={isPlaying ? 'animate-dash-scroll' : ''}>
        {[0, 70, 140, 210, 280, 350, 420].map((x) => (
          <rect key={x} x={x} y="208" width="36" height="4" rx="2" fill="#fb923c" opacity="0.85" />
        ))}
      </g>
      <polygon points="344,154 440,132 440,192 344,170" fill="#fde68a" opacity="0.28" />
      <g className={isPlaying ? 'animate-gentle-bob' : ''}>
        <rect x="86" y="72" width="176" height="104" rx="6" fill="#b91c1c" stroke="#fbbf24" strokeWidth="2" />
        <rect x="96" y="84" width="156" height="16" rx="2" fill="#f59e0b" />
        <polygon points="104,116 144,156 104,156" fill="#fb923c" opacity="0.85" />
        <polygon points="174,116 214,156 174,156" fill="#22c55e" opacity="0.75" />
        <path d="M262 96 H322 L346 130 V176 H262 Z" fill="#ea580c" stroke="#fde047" strokeWidth="2" />
        <rect x="276" y="106" width="42" height="28" rx="3" fill="#0f172a" stroke="#fef3c7" strokeWidth="1.5" />
        <circle cx="338" cy="160" r="6" fill="#fef08a" />
        {[128, 198, 306].map((cx) => (
          <g key={cx}>
            <circle cx={cx} cy="178" r="18" fill="#09090b" />
            <circle cx={cx} cy="178" r="9" fill="#64748b" />
            <circle cx={cx} cy="178" r="4" fill="#fb923c" />
          </g>
        ))}
      </g>
    </svg>
  );
}

function ShaadiBaraatScene({ isPlaying }: { isPlaying: boolean }) {
  return (
    <svg viewBox="0 0 440 248" preserveAspectRatio="xMidYMid slice" className="w-full h-full block" role="img" aria-label="Shaadi mandap marigold lights and festive baraat stage">
      <rect width="440" height="248" fill="#1a0a13" />
      <polygon points="90,0 190,190 120,190" fill="#fbbf24" opacity={isPlaying ? '0.2' : '0.1'} />
      <polygon points="350,0 320,190 250,190" fill="#f43f5e" opacity={isPlaying ? '0.2' : '0.1'} />
      {/* Draped Marigold & Fairy Lights */}
      <path d="M0,24 Q110,64 220,24 Q330,64 440,24" fill="none" stroke="#fbbf24" strokeWidth="6" strokeDasharray="8 6" />
      <path d="M0,48 Q110,88 220,48 Q330,88 440,48" fill="none" stroke="#fb7185" strokeWidth="4" strokeDasharray="5 7" />
      {/* Festive Mandap Arch */}
      <path d="M120 192 V98 Q220 42 320 98 V192" fill="none" stroke="#fbbf24" strokeWidth="4" />
      {/* Hanging Diya Lamps */}
      {[150, 220, 290].map((lx, idx) => (
        <g key={lx}>
          <line x1={lx} y1={idx === 1 ? 66 : 82} x2={lx} y2="122" stroke="#fde68a" strokeWidth="1.5" />
          <circle cx={lx} cy="128" r={isPlaying ? 9 : 7} fill="#fbbf24" opacity="0.88" />
        </g>
      ))}
      <rect x="0" y="192" width="440" height="56" fill="#12060d" />
    </svg>
  );
}

function PartyDanceScene({ isPlaying }: { isPlaying: boolean }) {
  return (
    <svg viewBox="0 0 440 248" preserveAspectRatio="xMidYMid slice" className="w-full h-full block" role="img" aria-label="Disco mirror ball, neon spotlights, and dance floor beams">
      <rect width="440" height="248" fill="#12091e" />
      <polygon points="220,70 20,248 140,248" fill="#f472b6" opacity={isPlaying ? '0.2' : '0.1'} />
      <polygon points="220,70 420,248 300,248" fill="#a855f7" opacity={isPlaying ? '0.22' : '0.1'} />
      <line x1="220" y1="0" x2="220" y2="42" stroke="#e9d5ff" strokeWidth="2" />
      <circle cx="220" cy="76" r="34" fill="#2e1065" stroke="#f472b6" strokeWidth="2.5" />
      <ellipse cx="220" cy="76" rx="16" ry="34" fill="none" stroke="#e879f9" strokeWidth="1.2" />
      <line x1="186" y1="76" x2="254" y2="76" stroke="#f472b6" strokeWidth="1.2" />
      {[80, 128, 176, 264, 312, 360].map((x, idx) => (
        <rect
          key={x}
          x={x}
          y={194 - ((idx % 3) + 1) * 14}
          width="24"
          height={((idx % 3) + 1) * 14}
          rx="3"
          fill={idx % 2 === 0 ? '#f472b6' : '#c084fc'}
          opacity={isPlaying ? '0.78' : '0.42'}
        />
      ))}
      <rect x="0" y="194" width="440" height="54" fill="#0b0514" />
    </svg>
  );
}

function HeartbreakDardScene({ isPlaying }: { isPlaying: boolean }) {
  return (
    <svg viewBox="0 0 440 248" preserveAspectRatio="xMidYMid slice" className="w-full h-full block" role="img" aria-label="Rainy midnight window and glowing crescent moon for heartbreak melodies">
      <rect width="440" height="248" fill="#090e1a" />
      <circle cx="332" cy="64" r="24" fill="#60a5fa" opacity={isPlaying ? '0.28' : '0.18'} />
      <circle cx="342" cy="58" r="22" fill="#090e1a" />
      <rect x="130" y="34" width="180" height="148" rx="8" fill="#0f172a" stroke="#3b82f6" strokeOpacity="0.45" strokeWidth="2" />
      <line x1="220" y1="34" x2="220" y2="182" stroke="#1e3a8a" strokeWidth="2" />
      <line x1="130" y1="108" x2="310" y2="108" stroke="#1e3a8a" strokeWidth="2" />
      {[155, 185, 245, 275].map((x, idx) => (
        <line key={x} x1={x} y1={52 + idx * 12} x2={x - 10} y2={92 + idx * 12} stroke="#93c5fd" strokeOpacity="0.45" strokeWidth="1.5" strokeLinecap="round" />
      ))}
      <rect x="0" y="182" width="440" height="66" fill="#060912" />
    </svg>
  );
}

function PyaarRomanceScene({ isPlaying }: { isPlaying: boolean }) {
  return (
    <svg viewBox="0 0 440 248" preserveAspectRatio="xMidYMid slice" className="w-full h-full block" role="img" aria-label="Candlelit balcony moonlight and soft romantic glow">
      <rect width="440" height="248" fill="#180a10" />
      <circle cx="220" cy="110" r={isPlaying ? 68 : 56} fill="#fb7185" opacity="0.16" />
      <circle cx="220" cy="110" r="36" fill="#fda4af" opacity="0.22" />
      <path
        d="M220 144 C220 144 176 114 176 88 C176 74 187 64 200 64 C209 64 216 69 220 76 C224 69 231 64 240 64 C253 64 264 74 264 88 C264 114 220 144 220 144 Z"
        fill="#fb7185"
        fillOpacity="0.34"
        stroke="#fda4af"
        strokeWidth="2"
      />
      <rect x="0" y="184" width="440" height="64" fill="#11060b" />
    </svg>
  );
}

function PuraneHitsScene({ isPlaying }: { isPlaying: boolean }) {
  return (
    <svg viewBox="0 0 440 248" preserveAspectRatio="xMidYMid slice" className="w-full h-full block" role="img" aria-label="Vintage wooden transistor radio and cassette deck for 90s and old classics">
      <rect width="440" height="248" fill="#16130b" />
      <rect x="0" y="188" width="440" height="60" fill="#0e0b06" />
      <line x1="126" y1="68" x2="88" y2="16" stroke="#eab308" strokeWidth="3" strokeLinecap="round" />
      <circle cx="88" cy="16" r="4" fill="#fde047" />
      <rect x="96" y="64" width="248" height="126" rx="14" fill="#78350f" stroke="#eab308" strokeWidth="2.5" />
      <rect x="114" y="82" width="110" height="90" rx="8" fill="#451a03" />
      {[92, 104, 116, 128, 140, 152, 164].map((y) => (
        <line key={y} x1="124" y1={y} x2="214" y2={y} stroke="#b45309" strokeWidth="3" strokeLinecap="round" />
      ))}
      <rect x="238" y="84" width="88" height="38" rx="5" fill="#fef3c7" opacity="0.92" />
      <line x1="246" y1="104" x2="318" y2="104" stroke="#78350f" strokeWidth="1.5" />
      <rect x={isPlaying ? 286 : 268} y="88" width="3" height="30" fill="#dc2626" />
      <circle cx="262" cy="150" r="14" fill="#d97706" stroke="#fef08a" strokeWidth="2" />
      <circle cx="304" cy="150" r="14" fill="#d97706" stroke="#fef08a" strokeWidth="2" />
    </svg>
  );
}

function GymJoshScene({ isPlaying }: { isPlaying: boolean }) {
  return (
    <svg viewBox="0 0 440 248" preserveAspectRatio="xMidYMid slice" className="w-full h-full block" role="img" aria-label="High-energy gym weights and neon emerald pulse">
      <rect width="440" height="248" fill="#09130d" />
      <circle cx="220" cy="124" r={isPlaying ? 78 : 66} fill="#34d399" opacity="0.14" />
      <line x1="112" y1="124" x2="328" y2="124" stroke="#a7f3d0" strokeWidth="8" strokeLinecap="round" />
      <rect x="122" y="84" width="18" height="80" rx="4" fill="#10b981" />
      <rect x="144" y="96" width="14" height="56" rx="3" fill="#059669" />
      <rect x="300" y="84" width="18" height="80" rx="4" fill="#10b981" />
      <rect x="282" y="96" width="14" height="56" rx="3" fill="#059669" />
      <rect x="0" y="190" width="440" height="58" fill="#050c08" />
    </svg>
  );
}

function DesiBhojpuriScene({ isPlaying }: { isPlaying: boolean }) {
  return (
    <svg viewBox="0 0 440 248" preserveAspectRatio="xMidYMid slice" className="w-full h-full block" role="img" aria-label="Desi stage spotlights, bass towers, and dholak drum">
      <rect width="440" height="248" fill="#170a16" />
      <polygon points="80,0 185,180 120,180" fill="#f97316" opacity={isPlaying ? '0.24' : '0.12'} />
      <polygon points="360,0 320,180 255,180" fill="#ec4899" opacity={isPlaying ? '0.22' : '0.1'} />
      <path d="M0,26 Q110,58 220,26 Q330,58 440,26" fill="none" stroke="#f59e0b" strokeWidth="6" strokeDasharray="8 6" />
      {[56, 330].map((sx) => (
        <g key={sx}>
          <rect x={sx} y="66" width="54" height="118" rx="6" fill="#2d1731" stroke="#f97316" strokeWidth="2" />
          <circle cx={sx + 27} cy="98" r="16" fill="#111827" stroke="#f43f5e" strokeWidth="2" />
          <circle cx={sx + 27} cy="148" r="20" fill="#111827" stroke="#f97316" strokeWidth="2.5" />
          <circle cx={sx + 27} cy="148" r={isPlaying ? 8 : 6} fill="#f97316" />
        </g>
      ))}
      <ellipse cx="220" cy="146" rx="54" ry="30" fill="#b45309" stroke="#fde047" strokeWidth="2.5" />
      <ellipse cx="168" cy="146" rx="10" ry="28" fill="#fef3c7" />
      <ellipse cx="272" cy="146" rx="10" ry="28" fill="#fef3c7" />
      <path d="M180 124 L200 168 L220 122 L240 168 L260 124" fill="none" stroke="#fef08a" strokeWidth="2" />
      <rect x="0" y="184" width="440" height="64" fill="#110714" />
    </svg>
  );
}
