import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { startRainAudio, stopRainAudio, triggerSoftThunder } from '../utils/rainAudio';

interface RainAtmosphereProps {
  enabled: boolean;
}

interface RainDrop {
  x: number;
  y: number;
  len: number;
  speed: number;
  opacity: number;
  width: number;
}

const LIGHTNING_PATHS = [
  'M 18 0 L 13 24 L 22 28 L 11 58 L 19 60 L 6 95',
  'M 56 0 L 62 22 L 53 26 L 65 54 L 57 57 L 70 88',
  'M 82 0 L 76 20 L 84 25 L 72 56 L 79 59 L 68 90',
];

/**
 * Ambient monsoon overlay: soft drifting clouds, gentle slanted rain streaks,
 * occasional soft lightning flicker, and subtle Web Audio rain + distant thunder.
 */
export function RainAtmosphere({ enabled }: RainAtmosphereProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [lightningBolt, setLightningBolt] = useState<{
    id: number;
    pathIndex: number;
    xPct: number;
  } | null>(null);

  // Sync gentle Web Audio rain loop with toggle state
  useEffect(() => {
    if (enabled) {
      startRainAudio();
    } else {
      stopRainAudio();
    }
    return () => {
      stopRainAudio();
    };
  }, [enabled]);

  // Occasional soft lightning flash + delayed distant thunder rumble
  useEffect(() => {
    if (!enabled) {
      setLightningBolt(null);
      return;
    }

    let cancelled = false;
    let nextTimer: number | null = null;
    let clearTimer: number | null = null;
    let thunderTimer: number | null = null;

    const fireFlash = () => {
      if (cancelled) return;
      const bolt = {
        id: Date.now(),
        pathIndex: Math.floor(Math.random() * LIGHTNING_PATHS.length),
        xPct: 12 + Math.floor(Math.random() * 74),
      };
      setLightningBolt(bolt);

      thunderTimer = window.setTimeout(() => {
        if (!cancelled) triggerSoftThunder();
      }, 380 + Math.floor(Math.random() * 420));

      clearTimer = window.setTimeout(() => {
        if (!cancelled) setLightningBolt(null);
      }, 520);

      const nextDelay = 9500 + Math.floor(Math.random() * 7500);
      nextTimer = window.setTimeout(fireFlash, nextDelay);
    };

    // Soft introductory flash ~1.4s after turning Rain on so user feels it right away
    nextTimer = window.setTimeout(fireFlash, 1400);

    return () => {
      cancelled = true;
      if (nextTimer !== null) window.clearTimeout(nextTimer);
      if (clearTimer !== null) window.clearTimeout(clearTimer);
      if (thunderTimer !== null) window.clearTimeout(thunderTimer);
    };
  }, [enabled]);

  // Lightweight 60fps slanted raindrop canvas
  useEffect(() => {
    if (!enabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;
    let width = 0;
    let height = 0;
    let drops: RainDrop[] = [];

    const setup = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = width < 640 ? 58 : 96;
      drops = Array.from({ length: count }, () => ({
        x: Math.random() * (width + 120),
        y: Math.random() * height,
        len: 12 + Math.random() * 18,
        speed: 7.5 + Math.random() * 6.5,
        opacity: 0.14 + Math.random() * 0.28,
        width: 0.7 + Math.random() * 0.65,
      }));
    };

    setup();
    window.addEventListener('resize', setup);

    const drawFrame = () => {
      if (document.hidden) {
        rafId = window.requestAnimationFrame(drawFrame);
        return;
      }

      ctx.clearRect(0, 0, width, height);
      ctx.lineCap = 'round';

      const windX = -1.65;
      for (let i = 0; i < drops.length; i += 1) {
        const d = drops[i];
        ctx.strokeStyle = `rgba(205, 228, 255, ${d.opacity.toFixed(2)})`;
        ctx.lineWidth = d.width;
        ctx.beginPath();
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x + windX * 1.45, d.y + d.len);
        ctx.stroke();

        if (!reducedMotion) {
          d.x += windX;
          d.y += d.speed;
          if (d.y > height + 24 || d.x < -30) {
            d.x = Math.random() * (width + 140);
            d.y = -20 - Math.random() * 60;
          }
        }
      }

      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    rafId = window.requestAnimationFrame(drawFrame);

    return () => {
      window.removeEventListener('resize', setup);
      window.cancelAnimationFrame(rafId);
    };
  }, [enabled]);

  return (
    <AnimatePresence>
      {enabled && (
        <motion.div
          key="rain-atmosphere"
          data-testid="rain-atmosphere-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 pointer-events-none select-none z-[5] overflow-hidden"
          aria-hidden="true"
        >
          {/* Cool overcast atmospheric veil (subtle so theme colors remain vivid) */}
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(15, 23, 42, 0.42) 0%, rgba(15, 23, 42, 0.14) 48%, rgba(15, 23, 42, 0.24) 100%)',
            }}
          />

          {/* Soft Drifting Monsoon Cloud Banks in upper sky */}
          <div className="absolute -top-10 -left-[15%] w-[130%] h-[44%] opacity-75 animate-cloud-drift-slow">
            <div
              className="absolute top-0 left-[6%] w-[46%] h-44 sm:h-56 rounded-full blur-3xl"
              style={{
                background:
                  'radial-gradient(ellipse at center, rgba(71, 85, 105, 0.42) 0%, rgba(30, 41, 59, 0.18) 52%, transparent 78%)',
              }}
            />
            <div
              className="absolute top-3 left-[44%] w-[52%] h-48 sm:h-60 rounded-full blur-3xl"
              style={{
                background:
                  'radial-gradient(ellipse at center, rgba(51, 65, 85, 0.44) 0%, rgba(15, 23, 42, 0.2) 55%, transparent 80%)',
              }}
            />
          </div>

          <div className="absolute -top-6 -left-[12%] w-[124%] h-[38%] opacity-60 animate-cloud-drift-reverse">
            <div
              className="absolute top-2 left-[22%] w-[44%] h-40 sm:h-52 rounded-full blur-3xl"
              style={{
                background:
                  'radial-gradient(ellipse at center, rgba(100, 116, 139, 0.3) 0%, rgba(30, 41, 59, 0.14) 55%, transparent 78%)',
              }}
            />
            <div
              className="absolute top-0 right-[8%] w-[40%] h-44 sm:h-52 rounded-full blur-3xl"
              style={{
                background:
                  'radial-gradient(ellipse at center, rgba(71, 85, 105, 0.34) 0%, rgba(15, 23, 42, 0.16) 55%, transparent 80%)',
              }}
            />
          </div>

          {/* Soft Occasional Lightning Sky Glow & Delicate Upper-Sky Bolt */}
          <AnimatePresence>
            {lightningBolt && (
              <motion.div
                key={lightningBolt.id}
                data-testid="rain-lightning-flash"
                initial={{ opacity: 0 }}
                animate={{ opacity: [0, 0.2, 0.05, 0.26, 0] }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.48, times: [0, 0.18, 0.38, 0.56, 1] }}
                className="absolute inset-0"
              >
                <div
                  className="absolute inset-0"
                  style={{
                    background: `radial-gradient(ellipse at ${lightningBolt.xPct}% 16%, rgba(186, 230, 253, 0.72) 0%, rgba(129, 140, 248, 0.22) 38%, transparent 72%)`,
                  }}
                />
                <svg
                  viewBox="0 0 100 100"
                  className="absolute top-0 w-36 sm:w-52 h-44 sm:h-64 opacity-80"
                  style={{
                    left: `${Math.max(4, Math.min(78, lightningBolt.xPct - 10))}%`,
                    filter: 'drop-shadow(0 0 10px rgba(186, 230, 253, 0.85))',
                  }}
                >
                  <path
                    d={LIGHTNING_PATHS[lightningBolt.pathIndex]}
                    fill="none"
                    stroke="rgba(224, 242, 254, 0.9)"
                    strokeWidth="1.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Slanted Raindrop Streaks Canvas */}
          <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block" />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
