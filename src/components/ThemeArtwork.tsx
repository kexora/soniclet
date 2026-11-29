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
  'bus-driver',
  'deluxe-salon',
  'bhojpuri-bangers',
  'bartan-time',
  'raju-mistri',
  'papa-ke-gaane',
  'corporate-majdoor',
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
      {themeId === 'bus-driver' && <BusDriverScene isPlaying={isPlaying} />}
      {themeId === 'deluxe-salon' && <DeluxeSalonScene isPlaying={isPlaying} />}
      {themeId === 'bhojpuri-bangers' && <BhojpuriScene isPlaying={isPlaying} />}
      {themeId === 'bartan-time' && <BartanScene isPlaying={isPlaying} />}
      {themeId === 'raju-mistri' && <RajuMistriScene isPlaying={isPlaying} />}
      {themeId === 'papa-ke-gaane' && <PapaRadioScene isPlaying={isPlaying} />}
      {themeId === 'corporate-majdoor' && <CorporateScene isPlaying={isPlaying} />}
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

function BusDriverScene({ isPlaying }: { isPlaying: boolean }) {
  return (
    <svg
      viewBox="0 0 440 248"
      preserveAspectRatio="xMidYMid slice"
      className="w-full h-full block"
      role="img"
      aria-label="Colorful Indian highway bus driving at night on NH 48"
    >
      <defs>
        <linearGradient id="nh48-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1b130e" />
          <stop offset="55%" stopColor="#3c2a1e" />
          <stop offset="100%" stopColor="#261a13" />
        </linearGradient>
        <linearGradient id="headlight-cone" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#fde68a" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#fde68a" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width="440" height="248" fill="url(#nh48-sky)" />
      {/* Low-poly dusk clouds */}
      <polygon points="0,38 75,20 155,44 245,16 340,40 440,22 440,80 0,80" fill="#2c2019" opacity="0.7" />
      <polygon points="20,58 110,32 205,62 300,36 410,60 440,46 440,105 0,105" fill="#463427" opacity="0.55" />
      {/* Distant Aravalli ridges */}
      <polygon points="0,162 65,118 140,145 210,112 290,142 365,114 440,148 440,175 0,175" fill="#241913" />
      <polygon points="0,175 95,138 175,162 255,134 345,160 440,136 440,180 0,180" fill="#18100c" />
      {/* Roadside trees */}
      <circle cx="42" cy="148" r="14" fill="#3a2c1b" />
      <rect x="40" y="156" width="4" height="16" fill="#231810" />
      <circle cx="386" cy="146" r="16" fill="#332617" />
      <rect x="384" y="156" width="4" height="18" fill="#231810" />
      {/* NH48 Road */}
      <rect x="0" y="175" width="440" height="73" fill="#1b1512" />
      <line x1="0" y1="176" x2="440" y2="176" stroke="#6b5039" strokeWidth="2" />
      {/* Animated highway dashes */}
      <g className={isPlaying ? 'animate-dash-scroll' : ''}>
        {[0, 64, 128, 192, 256, 320, 384, 448].map((x) => (
          <rect key={x} x={x} y="206" width="32" height="4" rx="2" fill="#d97706" opacity="0.8" />
        ))}
      </g>
      {/* Headlight beam */}
      <polygon points="328,162 438,144 438,200 328,176" fill="url(#headlight-cone)" />
      <polygon points="104,164 40,152 40,192 104,174" fill="#ef4444" opacity="0.2" />

      {/* Bus Body */}
      <g className={isPlaying ? 'animate-gentle-bob' : ''}>
        {/* Luggage rack & bags on roof */}
        <rect x="116" y="76" width="198" height="4" rx="2" fill="#92400e" />
        <rect x="122" y="61" width="34" height="15" rx="2" fill="#b45309" />
        <rect x="160" y="57" width="42" height="19" rx="2" fill="#d97706" />
        <rect x="207" y="62" width="28" height="14" rx="2" fill="#0ea5e9" />
        <ellipse cx="252" cy="68" rx="11" ry="9" fill="#c2410c" />
        <rect x="268" y="60" width="38" height="16" rx="3" fill="#78350f" />

        {/* Colorful bus hull */}
        <rect x="108" y="80" width="222" height="96" rx="8" fill="#ea580c" />
        {/* Geometric colorful panels */}
        <polygon points="108,80 185,80 155,176 108,176" fill="#dc2626" />
        <polygon points="185,80 262,80 230,176 155,176" fill="#0284c7" />
        <polygon points="262,80 330,80 330,176 230,176" fill="#f59e0b" />
        <rect x="108" y="138" width="222" height="12" fill="#0f766e" />
        <rect x="108" y="150" width="222" height="6" fill="#fde047" />

        {/* Windows */}
        {[122, 152, 182, 212, 242, 272].map((wx, i) => (
          <g key={wx}>
            <rect x={wx} y="94" width="24" height="32" rx="3" fill="#1e293b" stroke="#fef3c7" strokeWidth="1.5" />
            <rect x={wx + 2} y="96" width="20" height="28" rx="2" fill={i % 2 === 0 ? '#f59e0b' : '#fb923c'} opacity="0.32" />
          </g>
        ))}
        {/* Driver windshield */}
        <rect x="302" y="94" width="24" height="38" rx="3" fill="#0f172a" stroke="#fef3c7" strokeWidth="1.5" />
        <rect x="305" y="98" width="14" height="18" rx="1" fill="#fde68a" opacity="0.28" />

        {/* Headlight & taillight */}
        <circle cx="326" cy="164" r="5.5" fill="#fef08a" />
        <circle cx="112" cy="164" r="4.5" fill="#ef4444" />

        {/* Wheels */}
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

function DeluxeSalonScene({ isPlaying }: { isPlaying: boolean }) {
  return (
    <svg viewBox="0 0 440 248" preserveAspectRatio="xMidYMid slice" className="w-full h-full block" role="img" aria-label="Vintage Indian Deluxe Salon mirror and barber chair">
      <rect width="440" height="248" fill="#111a21" />
      <rect x="0" y="182" width="440" height="66" fill="#0b1116" />
      {/* Tile grid */}
      {[40, 90, 140, 190, 240, 290, 340, 390].map((x) => (
        <line key={x} x1={x} y1="182" x2={x - 16} y2="248" stroke="#1e293b" strokeWidth="1" />
      ))}
      {/* Glowing Salon Mirror */}
      <rect x="130" y="26" width="180" height="128" rx="10" fill="#1e293b" stroke="#38bdf8" strokeWidth="3" />
      <rect x="140" y="36" width="160" height="108" rx="6" fill="#0f172a" />
      <line x1="154" y1="130" x2="224" y2="48" stroke="#38bdf8" strokeWidth="2" opacity="0.25" />
      <line x1="176" y1="134" x2="254" y2="48" stroke="#38bdf8" strokeWidth="1.5" opacity="0.18" />
      {/* Mirror vanity bulbs */}
      {[145, 175, 205, 235, 265, 295].map((bx) => (
        <circle key={bx} cx={bx} cy="26" r="4" fill={isPlaying ? '#fde68a' : '#94a3b8'} />
      ))}
      {/* Barber Pole */}
      <rect x="70" y="54" width="22" height="92" rx="11" fill="#f8fafc" stroke="#38bdf8" strokeWidth="2" />
      <path d="M72 72 L90 90 M72 96 L90 114 M72 120 L90 138" stroke="#ef4444" strokeWidth="6" />
      <path d="M72 60 L90 78 M72 84 L90 102 M72 108 L90 126" stroke="#0284c7" strokeWidth="6" />
      {/* Barber Chair */}
      <rect x="192" y="136" width="56" height="44" rx="8" fill="#0284c7" />
      <rect x="184" y="164" width="72" height="16" rx="5" fill="#0369a1" />
      <rect x="214" y="180" width="12" height="26" fill="#64748b" />
      <ellipse cx="220" cy="208" rx="34" ry="7" fill="#475569" />
      {/* Scissors icon accent on shelf */}
      <circle cx="348" cy="146" r="18" fill="#16232e" stroke="#38bdf8" strokeWidth="1.5" />
      <path d="M342 140 L355 153 M355 140 L342 153" stroke="#38bdf8" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

function BhojpuriScene({ isPlaying }: { isPlaying: boolean }) {
  return (
    <svg viewBox="0 0 440 248" preserveAspectRatio="xMidYMid slice" className="w-full h-full block" role="img" aria-label="High-energy stage speakers and dholak lights">
      <rect width="440" height="248" fill="#190c1c" />
      {/* Stage Spotlights */}
      <polygon points="80,0 185,180 120,180" fill="#fb7185" opacity={isPlaying ? '0.22' : '0.1'} />
      <polygon points="360,0 320,180 255,180" fill="#f59e0b" opacity={isPlaying ? '0.22' : '0.1'} />
      {/* Marigold Garland */}
      <path d="M0,26 Q110,58 220,26 Q330,58 440,26" fill="none" stroke="#f59e0b" strokeWidth="6" strokeDasharray="8 6" />
      {/* Left & Right Bass Towers */}
      {[56, 330].map((sx) => (
        <g key={sx}>
          <rect x={sx} y="66" width="54" height="118" rx="6" fill="#2d1731" stroke="#fb7185" strokeWidth="2" />
          <circle cx={sx + 27} cy="98" r="16" fill="#111827" stroke="#f43f5e" strokeWidth="2" />
          <circle cx={sx + 27} cy="148" r="20" fill="#111827" stroke="#fb7185" strokeWidth="2.5" />
          <circle cx={sx + 27} cy="148" r={isPlaying ? 8 : 6} fill="#fb7185" />
        </g>
      ))}
      {/* Center Dholak */}
      <ellipse cx="220" cy="146" rx="54" ry="30" fill="#b45309" stroke="#fde047" strokeWidth="2.5" />
      <ellipse cx="168" cy="146" rx="10" ry="28" fill="#fef3c7" />
      <ellipse cx="272" cy="146" rx="10" ry="28" fill="#fef3c7" />
      <path d="M180 124 L200 168 L220 122 L240 168 L260 124" fill="none" stroke="#fef08a" strokeWidth="2" />
      <rect x="0" y="184" width="440" height="64" fill="#110714" />
    </svg>
  );
}

function BartanScene({ isPlaying }: { isPlaying: boolean }) {
  return (
    <svg viewBox="0 0 440 248" preserveAspectRatio="xMidYMid slice" className="w-full h-full block" role="img" aria-label="Morning kitchen counter with pressure cooker and chai kettle">
      <rect width="440" height="248" fill="#101b16" />
      {/* Kitchen Tiles */}
      <rect x="0" y="0" width="440" height="168" fill="#14231c" />
      {[60, 120, 180, 240, 300, 360].map((x) => (
        <line key={x} x1={x} y1="0" x2={x} y2="168" stroke="#1e352a" strokeWidth="1" />
      ))}
      {/* Granite Counter */}
      <rect x="0" y="168" width="440" height="80" fill="#0b130f" />
      <line x1="0" y1="168" x2="440" y2="168" stroke="#34d399" strokeWidth="2" opacity="0.45" />

      {/* Pressure Cooker */}
      <rect x="136" y="114" width="88" height="54" rx="10" fill="#94a3b8" />
      <rect x="132" y="106" width="96" height="12" rx="4" fill="#cbd5e1" />
      <rect x="222" y="122" width="42" height="10" rx="4" fill="#1e293b" />
      {/* Whistle */}
      <rect x="174" y="92" width="12" height="14" rx="3" fill="#475569" />
      {isPlaying && (
        <g className="animate-steam">
          <circle cx="180" cy="76" r="6" fill="#a7f3d0" opacity="0.45" />
          <circle cx="188" cy="60" r="8" fill="#a7f3d0" opacity="0.3" />
        </g>
      )}
      {/* Chai Kettle */}
      <path d="M276 168 L286 118 L334 118 L344 168 Z" fill="#d97706" />
      <rect x="292" y="110" width="36" height="8" rx="3" fill="#f59e0b" />
      <path d="M336 130 Q358 130 356 154 Q354 164 342 162" fill="none" stroke="#f59e0b" strokeWidth="5" />
      {/* Stacked Plates */}
      {[158, 150, 142].map((y) => (
        <ellipse key={y} cx="84" cy={y} rx="30" ry="5" fill="#cbd5e1" stroke="#64748b" strokeWidth="1" />
      ))}
    </svg>
  );
}

function RajuMistriScene({ isPlaying }: { isPlaying: boolean }) {
  return (
    <svg viewBox="0 0 440 248" preserveAspectRatio="xMidYMid slice" className="w-full h-full block" role="img" aria-label="Sunset construction site with crane, brick stack, and Bluetooth speaker">
      <defs>
        <linearGradient id="site-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1e1209" />
          <stop offset="100%" stopColor="#43240f" />
        </linearGradient>
      </defs>
      <rect width="440" height="248" fill="url(#site-sky)" />
      {/* Sun */}
      <circle cx="330" cy="92" r="34" fill="#fb923c" opacity="0.35" />
      {/* Tower Crane */}
      <rect x="116" y="42" width="12" height="148" fill="#ea580c" opacity="0.85" />
      <rect x="64" y="44" width="190" height="10" fill="#fb923c" />
      <line x1="224" y1="54" x2="224" y2="112" stroke="#fed7aa" strokeWidth="2" />
      <rect x="214" y="112" width="20" height="14" fill="#9a3412" />
      {/* Ground */}
      <rect x="0" y="182" width="440" height="66" fill="#170f07" />
      {/* Brick Stack */}
      {[158, 170].map((y, row) =>
        [270, 304, 338].map((x) => (
          <rect
            key={`${row}-${x}`}
            x={x + row * 12}
            y={y}
            width="28"
            height="10"
            rx="1"
            fill="#c2410c"
            stroke="#431407"
            strokeWidth="1"
          />
        )),
      )}
      {/* Site Bluetooth Speaker */}
      <rect x="172" y="138" width="66" height="44" rx="8" fill="#1e293b" stroke="#fb923c" strokeWidth="2" />
      <circle cx="192" cy="160" r={isPlaying ? 11 : 9} fill="#0f172a" stroke="#fb923c" strokeWidth="2" />
      <circle cx="218" cy="160" r={isPlaying ? 11 : 9} fill="#0f172a" stroke="#fb923c" strokeWidth="2" />
    </svg>
  );
}

function PapaRadioScene({ isPlaying }: { isPlaying: boolean }) {
  return (
    <svg viewBox="0 0 440 248" preserveAspectRatio="xMidYMid slice" className="w-full h-full block" role="img" aria-label="Vintage wooden transistor radio and cassette deck">
      <rect width="440" height="248" fill="#17140d" />
      <rect x="0" y="188" width="440" height="60" fill="#0f0c08" />
      {/* Antenna */}
      <line x1="126" y1="68" x2="88" y2="16" stroke="#eab308" strokeWidth="3" strokeLinecap="round" />
      <circle cx="88" cy="16" r="4" fill="#fde047" />
      {/* Wooden Radio Body */}
      <rect x="96" y="64" width="248" height="126" rx="14" fill="#78350f" stroke="#eab308" strokeWidth="2.5" />
      {/* Speaker Grille */}
      <rect x="114" y="82" width="110" height="90" rx="8" fill="#451a03" />
      {[92, 104, 116, 128, 140, 152, 164].map((y) => (
        <line key={y} x1="124" y1={y} x2="214" y2={y} stroke="#b45309" strokeWidth="3" strokeLinecap="round" />
      ))}
      {/* Glowing Tuning Dial */}
      <rect x="238" y="84" width="88" height="38" rx="5" fill="#fef3c7" opacity="0.92" />
      <line x1="246" y1="104" x2="318" y2="104" stroke="#78350f" strokeWidth="1.5" />
      <rect x={isPlaying ? 286 : 268} y="88" width="3" height="30" fill="#dc2626" />
      {/* Knobs */}
      <circle cx="262" cy="150" r="14" fill="#d97706" stroke="#fef08a" strokeWidth="2" />
      <circle cx="304" cy="150" r="14" fill="#d97706" stroke="#fef08a" strokeWidth="2" />
    </svg>
  );
}

function CorporateScene({ isPlaying }: { isPlaying: boolean }) {
  return (
    <svg viewBox="0 0 440 248" preserveAspectRatio="xMidYMid slice" className="w-full h-full block" role="img" aria-label="Late night laptop workspace and steaming coffee cup">
      <rect width="440" height="248" fill="#0b101d" />
      {/* City skyline window */}
      <rect x="44" y="24" width="352" height="114" rx="8" fill="#11192e" stroke="#312e81" strokeWidth="1.5" />
      {[64, 108, 150, 210, 260, 316, 352].map((bx, i) => (
        <rect
          key={bx}
          x={bx}
          y={58 + (i % 3) * 18}
          width="28"
          height={80 - (i % 3) * 18}
          fill="#1e293b"
        />
      ))}
      {/* Desk */}
      <rect x="0" y="182" width="440" height="66" fill="#090d16" />
      {/* Laptop */}
      <rect x="134" y="86" width="160" height="96" rx="8" fill="#1e293b" stroke="#818cf8" strokeWidth="2" />
      <rect x="144" y="96" width="140" height="76" rx="3" fill="#0f172a" />
      {/* Code lines */}
      <rect x="154" y="108" width="66" height="5" rx="2" fill="#818cf8" />
      <rect x="154" y="120" width="96" height="5" rx="2" fill="#38bdf8" opacity="0.7" />
      <rect x="154" y="132" width="52" height="5" rx="2" fill="#34d399" opacity="0.75" />
      <rect x="154" y="144" width="84" height="5" rx="2" fill="#c084fc" opacity="0.65" />
      <polygon points="118,182 310,182 296,192 132,192" fill="#475569" />
      {/* Coffee Mug */}
      <rect x="328" y="148" width="30" height="34" rx="4" fill="#e2e8f0" />
      <path d="M358 156 Q370 156 370 166 Q370 176 358 176" fill="none" stroke="#e2e8f0" strokeWidth="3.5" />
      {isPlaying && (
        <g className="animate-steam">
          <path d="M338 140 Q334 130 340 122" fill="none" stroke="#a5b4fc" strokeWidth="2" strokeLinecap="round" />
          <path d="M348 142 Q352 132 346 124" fill="none" stroke="#a5b4fc" strokeWidth="2" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
}
