import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  setRainSubmersionDepth,
  startRainAudio,
  stopRainAudio,
  triggerSoftThunder,
} from '../utils/rainAudio';
import {
  INITIAL_PUDDLE_RATIO,
  computeWaterFillRatio,
  sampleWaveSurfaceY,
} from '../utils/rainWaterPhysics';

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
  depth: number; // 0.35 (distant) -> 1.0 (crisp foreground)
}

interface SplashDroplet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  life: number;
  maxLife: number;
  opacity: number;
}

interface SplashCrown {
  x: number;
  y: number;
  radius: number;
  life: number;
  maxLife: number;
}

interface SurfaceRipple {
  x: number;
  yOffset: number;
  rx: number;
  maxRx: number;
  life: number;
  maxLife: number;
  opacity: number;
}

interface UnderwaterBubble {
  x: number;
  y: number;
  vy: number;
  radius: number;
  wobblePhase: number;
  wobbleSpeed: number;
  wobbleAmp: number;
  opacity: number;
}

const LIGHTNING_PATHS = [
  'M 18 0 L 13 24 L 22 28 L 11 58 L 19 60 L 6 95',
  'M 56 0 L 62 22 L 53 26 L 65 54 L 57 57 L 70 88',
  'M 82 0 L 76 20 L 84 25 L 72 56 L 79 59 L 68 90',
];

function getExternalPreviewProgress(): number | null {
  if (typeof window === 'undefined') return null;
  const raw = (window as unknown as { __sonicletWaterPreview?: number }).__sonicletWaterPreview;
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return Math.max(INITIAL_PUDDLE_RATIO, Math.min(1, raw));
  }
  return null;
}

/**
 * Ambient monsoon & rising-water immersion engine:
 * - Sky layer (z-[5]): overcast veil, slow drifting monsoon clouds, soft lightning bolts.
 * - Foreground interactive-passthrough layer (z-[25], pointer-events-none):
 *   realistic multi-depth raindrops, physical splash crowns & leaping droplets,
 *   expanding elliptical water ripples, a rising 30-minute translucent water body
 *   with undulating specular meniscus, underwater caustic reflections, light shafts,
 *   refracted glass backdrop, and rising micro-bubbles.
 */
export function RainAtmosphere({ enabled }: RainAtmosphereProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const waterGlassRef = useRef<HTMLDivElement | null>(null);
  const waterLayerRef = useRef<HTMLDivElement | null>(null);
  const lightningGlowRef = useRef(0);

  const [lightningBolt, setLightningBolt] = useState<{
    id: number;
    pathIndex: number;
    xPct: number;
  } | null>(null);

  // Sync gentle Web Audio rain loop with toggle state
  useEffect(() => {
    if (enabled) {
      startRainAudio();
      setRainSubmersionDepth(INITIAL_PUDDLE_RATIO);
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
      lightningGlowRef.current = 0;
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
      lightningGlowRef.current = 1;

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

  // 60fps Rain + Splash + Ripples + 30-Minute Rising Water & Underwater Reflections Canvas
  useEffect(() => {
    if (!enabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const startTimeMs = performance.now();
    let rafId = 0;
    let lastFrameMs = startTimeMs;
    let lastAudioUpdateMs = 0;
    let lastGlassTopPx = -999;
    let lastGlassFilterBucket = -1;
    let lastWaterFillText = '';
    let width = 0;
    let height = 0;
    let drops: RainDrop[] = [];
    const splashDroplets: SplashDroplet[] = [];
    const splashCrowns: SplashCrown[] = [];
    const surfaceRipples: SurfaceRipple[] = [];
    const bubbles: UnderwaterBubble[] = [];

    const createDrop = (randomY: boolean): RainDrop => {
      const depth = 0.35 + Math.random() * 0.65;
      return {
        x: Math.random() * (width + 160),
        y: randomY ? Math.random() * height : -18 - Math.random() * 90,
        len: (10 + Math.random() * 17) * (0.65 + depth * 0.55),
        speed: (6.5 + Math.random() * 6.5) * (0.65 + depth * 0.6),
        opacity: (0.14 + Math.random() * 0.24) * (0.55 + depth * 0.55),
        width: 0.65 + depth * 0.85,
        depth,
      };
    };

    const spawnSplash = (impactX: number, impactY: number, depth: number) => {
      // Tiny luminous crown cup right where the drop strikes the water
      if (splashCrowns.length < 28 && depth > 0.52) {
        splashCrowns.push({
          x: impactX,
          y: impactY,
          radius: 3.5 + depth * 4.5,
          life: 0,
          maxLife: 10 + Math.floor(Math.random() * 6),
        });
      }

      // Arcing splash water beads ("chalakata hai" physical bounce)
      const count = depth > 0.72 ? 4 + Math.floor(Math.random() * 2) : 2 + Math.floor(Math.random() * 2);
      for (let i = 0; i < count; i += 1) {
        if (splashDroplets.length >= 115) break;
        const spread = (i / Math.max(1, count - 1) - 0.5) * 2 + (Math.random() - 0.5) * 0.55;
        splashDroplets.push({
          x: impactX + spread * 2.4,
          y: impactY - 1,
          vx: spread * (1.25 + Math.random() * 1.65) * depth,
          vy: -(2.1 + Math.random() * 2.8) * (0.7 + depth * 0.45),
          radius: (0.85 + Math.random() * 1.15) * (0.75 + depth * 0.35),
          life: 0,
          maxLife: 18 + Math.floor(Math.random() * 16),
          opacity: 0.45 + depth * 0.42,
        });
      }

      // Expanding perspective elliptical ripple ring on the water surface
      if (surfaceRipples.length < 46) {
        surfaceRipples.push({
          x: impactX,
          yOffset: (Math.random() - 0.5) * 3.5,
          rx: 2.2,
          maxRx: (16 + Math.random() * 22) * (0.7 + depth * 0.45),
          life: 0,
          maxLife: 28 + Math.floor(Math.random() * 18),
          opacity: 0.34 + depth * 0.3,
        });
      }
    };

    const spawnBubble = (x: number, y: number, small = false) => {
      if (bubbles.length >= 38) return;
      bubbles.push({
        x,
        y,
        vy: -(0.35 + Math.random() * 0.75),
        radius: small ? 1.1 + Math.random() * 1.4 : 1.5 + Math.random() * 2.9,
        wobblePhase: Math.random() * Math.PI * 2,
        wobbleSpeed: 1.4 + Math.random() * 2.2,
        wobbleAmp: 0.35 + Math.random() * 0.85,
        opacity: 0.22 + Math.random() * 0.32,
      });
    };

    const setup = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      lastGlassTopPx = -999;

      const count = width < 640 ? 68 : 110;
      drops = Array.from({ length: count }, () => createDrop(true));
    };

    // Pre-render one tiny offscreen soft cyan glow texture for ultra-fast light shafts & caustics
    const glowSprite = document.createElement('canvas');
    glowSprite.width = 128;
    glowSprite.height = 128;
    const gCtx = glowSprite.getContext('2d');
    if (gCtx) {
      const g = gCtx.createRadialGradient(64, 64, 4, 64, 64, 64);
      g.addColorStop(0, 'rgba(210, 240, 255, 1)');
      g.addColorStop(0.45, 'rgba(110, 205, 250, 0.42)');
      g.addColorStop(1, 'rgba(56, 189, 248, 0)');
      gCtx.fillStyle = g;
      gCtx.fillRect(0, 0, 128, 128);
    }

    setup();
    window.addEventListener('resize', setup);

    const drawFrame = (nowMs: number) => {
      if (document.hidden) {
        lastFrameMs = nowMs;
        rafId = window.requestAnimationFrame(drawFrame);
        return;
      }

      // Smooth ~38fps pacing leaves ample CPU/GPU headroom for YouTube playback & mobile battery
      const frameDeltaMs = nowMs - lastFrameMs;
      if (frameDeltaMs < 24 && lastFrameMs !== startTimeMs) {
        rafId = window.requestAnimationFrame(drawFrame);
        return;
      }

      const dtScale = Math.min(2.4, Math.max(0.5, frameDeltaMs / 16.67));
      lastFrameMs = nowMs;
      const elapsedMs = nowMs - startTimeMs;
      const timeSec = elapsedMs / 1000;

      // Decay lightning reflection boost smoothly
      if (lightningGlowRef.current > 0.005) {
        lightningGlowRef.current *= Math.pow(0.91, dtScale);
      } else {
        lightningGlowRef.current = 0;
      }
      const flashBoost = lightningGlowRef.current;

      // 30-minute gradual rising water curve (or external test preview override if explicitly set)
      const previewOverride = getExternalPreviewProgress();
      const fillRatio = previewOverride ?? computeWaterFillRatio(elapsedMs);
      const baseSurfaceY = height * (1 - fillRatio);

      // Update underwater optical sheen clip ONLY when waterline meaningfully changes
      if (waterGlassRef.current) {
        const clampedTopPx = Math.round(Math.max(0, Math.min(height, baseSurfaceY)));
        if (Math.abs(clampedTopPx - lastGlassTopPx) >= 1) {
          lastGlassTopPx = clampedTopPx;
          waterGlassRef.current.style.top = `${clampedTopPx}px`;
        }
        const filterBucket = Math.round(fillRatio * 20);
        if (filterBucket !== lastGlassFilterBucket) {
          lastGlassFilterBucket = filterBucket;
          waterGlassRef.current.style.opacity = (0.35 + fillRatio * 0.65).toFixed(2);
        }
      }
      if (waterLayerRef.current) {
        const fillText = (fillRatio * 100).toFixed(1);
        if (fillText !== lastWaterFillText) {
          lastWaterFillText = fillText;
          waterLayerRef.current.dataset.waterFill = fillText;
        }
      }
      if (nowMs - lastAudioUpdateMs > 1200) {
        lastAudioUpdateMs = nowMs;
        setRainSubmersionDepth(fillRatio);
      }

      ctx.clearRect(0, 0, width, height);

      // ------------------------------------------------------------------
      // 1. RISING WATER BODY + UNDERWATER CAUSTICS + LIGHT SHAFTS + REFLECTIONS
      // ------------------------------------------------------------------
      const waveStep = width < 640 ? 22 : 26;
      const surfacePoints: Array<{ x: number; y: number }> = [];
      for (let x = 0; x <= width + waveStep; x += waveStep) {
        const px = Math.min(width, x);
        surfacePoints.push({
          x: px,
          y: sampleWaveSurfaceY(px, baseSurfaceY, timeSec, fillRatio),
        });
      }

      ctx.beginPath();
      ctx.moveTo(0, height + 2);
      for (let i = 0; i < surfacePoints.length; i += 1) {
        const pt = surfacePoints[i];
        ctx.lineTo(pt.x, pt.y);
      }
      ctx.lineTo(width, height + 2);
      ctx.closePath();

      // Translucent deep-aqua / monsoon-indigo water gradient (keeps songs & UI crystal clear)
      const waterGrad = ctx.createLinearGradient(0, Math.max(0, baseSurfaceY - 8), 0, height);
      waterGrad.addColorStop(0, `rgba(125, 211, 252, ${(0.15 + flashBoost * 0.13).toFixed(3)})`);
      waterGrad.addColorStop(0.16, `rgba(14, 116, 144, ${(0.19 + fillRatio * 0.06).toFixed(3)})`);
      waterGrad.addColorStop(0.58, `rgba(12, 74, 110, ${(0.23 + fillRatio * 0.08).toFixed(3)})`);
      waterGrad.addColorStop(1, `rgba(7, 26, 54, ${(0.31 + fillRatio * 0.1).toFixed(3)})`);
      ctx.fillStyle = waterGrad;
      ctx.fill();

      const waterHeightPx = Math.max(12, height - baseSurfaceY);

      // Rectangular clip from just below wave trough down to bottom (100x faster than polygon clip)
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, Math.max(0, baseSurfaceY + 2), width, Math.max(0, height - baseSurfaceY + 4));
      ctx.clip();

      // 1A. Soft Feathered Underwater Diagonal Light Shafts (Fast sprite blits)
      if (fillRatio > 0.07) {
        ctx.save();
        const rayCount = width < 640 ? 3 : 4;
        const rayAlpha = Math.min(1, (fillRatio - 0.07) / 0.25) * (0.11 + flashBoost * 0.14);
        ctx.globalAlpha = rayAlpha;
        for (let r = 0; r < rayCount; r += 1) {
          const anchorRatio = (r + 0.5) / rayCount;
          const sway = Math.sin(timeSec * (0.38 + r * 0.11) + r * 1.7) * (width * 0.05);
          const cx = width * anchorRatio + sway;
          const cy = baseSurfaceY + waterHeightPx * 0.36;
          const rw = width * (0.2 + (r % 2) * 0.06);
          const rh = Math.max(150, waterHeightPx * 0.95);

          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(-0.2);
          ctx.drawImage(glowSprite, -rw * 0.5, -rh * 0.5, rw, rh);
          ctx.restore();
        }
        ctx.restore();
      }

      // 1B. Shimmering Underside-of-Surface Mirror Reflection Glints (Organic broken highlights)
      ctx.save();
      const glintCount = width < 640 ? 12 : 20;
      const glintDepthMax = Math.min(waterHeightPx * 0.52, 160);
      ctx.lineCap = 'round';
      for (let g = 0; g < glintCount; g += 1) {
        const seed = g * 1.6180339;
        const depthNorm = (g * 0.37) % 1;
        const gxBase = ((g + 0.5) / glintCount) * width;
        const drift = Math.sin(timeSec * (0.85 + (g % 4) * 0.22) + seed * 4) * 26;
        const gx = gxBase + drift;
        const gy = baseSurfaceY + 10 + depthNorm * glintDepthMax;
        if (gy > height) continue;

        const halfLen = (18 + ((g * 19) % 34)) * (1 - depthNorm * 0.35);
        const pulse = 0.55 + 0.45 * Math.sin(timeSec * (1.8 + (g % 3) * 0.5) + seed * 7);
        const alpha = 0.17 * (1 - depthNorm * 0.78) * pulse * (1 + flashBoost * 1.35);
        if (alpha <= 0.01) continue;

        ctx.strokeStyle = `rgba(218, 244, 255, ${alpha.toFixed(3)})`;
        ctx.lineWidth = Math.max(1.0, 2.5 * (1 - depthNorm * 0.55));
        ctx.beginPath();
        ctx.moveTo(gx - halfLen, gy + Math.sin(timeSec * 1.6 + g) * 2.2);
        ctx.quadraticCurveTo(gx, gy - 2.2, gx + halfLen, gy + Math.cos(timeSec * 1.4 + g) * 2.2);
        ctx.stroke();
      }

      // 1C. Organic Drifting Underwater Caustic Light Pools (Fast pre-rendered sprite blits)
      if (fillRatio > 0.1) {
        const poolCount = width < 640 ? 6 : 9;
        const causticStrength =
          Math.min(1, (fillRatio - 0.1) / 0.24) * (0.11 + flashBoost * 0.12);
        for (let p = 0; p < poolCount; p += 1) {
          const phase = p * 2.13;
          const px =
            ((p + 0.5) / poolCount) * width +
            Math.sin(timeSec * (0.52 + (p % 3) * 0.16) + phase) * (width * 0.08);
          const py =
            baseSurfaceY +
            waterHeightPx * (0.18 + ((p * 0.29) % 0.7)) +
            Math.cos(timeSec * (0.64 + (p % 4) * 0.13) + phase) * 18;
          const rw = (width < 640 ? 128 : 220) * (0.7 + ((p * 0.31) % 0.65));
          const rh = rw * (0.34 + 0.08 * Math.sin(timeSec * 0.9 + phase));
          const shimmer = 0.6 + 0.4 * Math.sin(timeSec * 1.45 + phase * 1.7);

          ctx.globalAlpha = causticStrength * shimmer;
          ctx.drawImage(glowSprite, px - rw * 0.5, py - rh * 0.5, rw, rh);
        }
      }
      ctx.restore();

      // 1D. Rising Underwater Micro-Bubbles with specular highlight dot
      if (!reducedMotion && fillRatio > 0.08 && Math.random() < 0.16 * dtScale) {
        spawnBubble(
          Math.random() * width,
          height - Math.random() * Math.min(height * 0.28, waterHeightPx * 0.72),
          false,
        );
      }

      for (let i = bubbles.length - 1; i >= 0; i -= 1) {
        const b = bubbles[i];
        if (!reducedMotion) {
          b.y += b.vy * dtScale;
          b.wobblePhase += b.wobbleSpeed * 0.016 * dtScale;
          b.x += Math.sin(b.wobblePhase) * b.wobbleAmp * dtScale;
        }
        const surfaceHere = sampleWaveSurfaceY(b.x, baseSurfaceY, timeSec, fillRatio);
        if (b.y <= surfaceHere + 2) {
          if (fillRatio < 0.985 && surfaceRipples.length < 46) {
            surfaceRipples.push({
              x: b.x,
              yOffset: 0,
              rx: 1.5,
              maxRx: 10 + b.radius * 3,
              life: 0,
              maxLife: 20,
              opacity: 0.26,
            });
          }
          bubbles.splice(i, 1);
          continue;
        }
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(224, 242, 254, ${b.opacity.toFixed(2)})`;
        ctx.lineWidth = 0.9;
        ctx.stroke();

        // Crisp specular bubble reflection glint
        ctx.beginPath();
        ctx.arc(b.x - b.radius * 0.34, b.y - b.radius * 0.34, Math.max(0.45, b.radius * 0.26), 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.85, b.opacity * 1.65).toFixed(2)})`;
        ctx.fill();
      }

      ctx.restore(); // End water body clip

      // ------------------------------------------------------------------
      // 2. LUMINOUS UNDULATING WATER SURFACE MENISCUS (Visible until 99.5%)
      // ------------------------------------------------------------------
      if (fillRatio < 0.995) {
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        ctx.beginPath();
        for (let i = 0; i < surfacePoints.length; i += 1) {
          const pt = surfacePoints[i];
          if (i === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        }
        ctx.strokeStyle = `rgba(125, 211, 252, ${(0.36 + flashBoost * 0.35).toFixed(3)})`;
        ctx.lineWidth = 4.5;
        ctx.stroke();

        ctx.strokeStyle = `rgba(240, 249, 255, ${(0.68 + flashBoost * 0.3).toFixed(3)})`;
        ctx.lineWidth = 1.35;
        ctx.stroke();
        ctx.restore();
      }

      // ------------------------------------------------------------------
      // 3. EXPANDING WATER SURFACE RIPPLES (Elliptical perspective rings)
      // ------------------------------------------------------------------
      if (fillRatio < 0.995) {
        for (let i = surfaceRipples.length - 1; i >= 0; i -= 1) {
          const rip = surfaceRipples[i];
          if (!reducedMotion) {
            rip.life += dtScale;
          }
          const t = rip.life / rip.maxLife;
          if (t >= 1) {
            surfaceRipples.splice(i, 1);
            continue;
          }
          const easeOut = 1 - Math.pow(1 - t, 2.2);
          const rx = rip.rx + (rip.maxRx - rip.rx) * easeOut;
          const ry = rx * 0.24;
          const cy = sampleWaveSurfaceY(rip.x, baseSurfaceY, timeSec, fillRatio) + rip.yOffset;
          const alpha = rip.opacity * (1 - t) * (1 + flashBoost * 0.6);

          ctx.beginPath();
          ctx.ellipse(rip.x, cy + 1.5, rx, ry, 0, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(224, 242, 254, ${Math.min(0.88, alpha).toFixed(3)})`;
          ctx.lineWidth = Math.max(0.65, 1.5 * (1 - t * 0.55));
          ctx.stroke();

          if (rx > 8) {
            ctx.beginPath();
            ctx.ellipse(rip.x, cy + 1.5, rx * 0.56, ry * 0.56, 0, 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(186, 230, 253, ${(alpha * 0.55).toFixed(3)})`;
            ctx.lineWidth = 0.75;
            ctx.stroke();
          }
        }
      }

      // ------------------------------------------------------------------
      // 4. REALISTIC FALLING RAINDROPS + IMPACT COLLISION AT WATER SURFACE
      // ------------------------------------------------------------------
      ctx.lineCap = 'round';
      const airVisibility = fillRatio > 0.96 ? Math.max(0, (1 - fillRatio) / 0.04) : 1;

      if (airVisibility > 0.02) {
        for (let i = 0; i < drops.length; i += 1) {
          const d = drops[i];
          const windX = -1.55 * d.depth;
          const tipX = d.x + windX * 1.4;
          const tipY = d.y + d.len;
          const surfaceHere = sampleWaveSurfaceY(tipX, baseSurfaceY, timeSec, fillRatio);

          if (d.y < surfaceHere) {
            const clampedTipY = Math.min(tipY, surfaceHere);
            const ratioDrawn = (clampedTipY - d.y) / Math.max(1, d.len);
            const clampedTipX = d.x + (tipX - d.x) * ratioDrawn;
            const alpha = Math.min(0.85, d.opacity * (1 + flashBoost * 0.55) * airVisibility);

            ctx.strokeStyle = `rgba(219, 238, 255, ${alpha.toFixed(3)})`;
            ctx.lineWidth = d.width;
            ctx.beginPath();
            ctx.moveTo(d.x, d.y);
            ctx.lineTo(clampedTipX, clampedTipY);
            ctx.stroke();

            if (d.depth > 0.72 && clampedTipY < surfaceHere) {
              ctx.fillStyle = `rgba(248, 252, 255, ${Math.min(0.92, alpha * 1.25).toFixed(3)})`;
              ctx.beginPath();
              ctx.arc(clampedTipX, clampedTipY, d.width * 0.65, 0, Math.PI * 2);
              ctx.fill();
            }
          }

          if (!reducedMotion) {
            d.x += windX * dtScale;
            d.y += d.speed * dtScale;

            if (d.y + d.len >= surfaceHere) {
              if (tipX >= -10 && tipX <= width + 10) {
                spawnSplash(tipX, surfaceHere, d.depth);
                if (fillRatio > 0.06 && d.depth > 0.78 && Math.random() < 0.24) {
                  spawnBubble(tipX, surfaceHere + 6 + Math.random() * 10, true);
                }
              }
              drops[i] = createDrop(false);
            } else if (d.x < -40) {
              drops[i] = createDrop(false);
            }
          }
        }
      }

      // ------------------------------------------------------------------
      // 5. SPLASH CROWNS & LEAPING SPLASH DROPLETS ("Chalakata" Effect)
      // ------------------------------------------------------------------
      if (fillRatio < 0.995) {
        for (let i = splashCrowns.length - 1; i >= 0; i -= 1) {
          const c = splashCrowns[i];
          if (!reducedMotion) c.life += dtScale;
          const t = c.life / c.maxLife;
          if (t >= 1) {
            splashCrowns.splice(i, 1);
            continue;
          }
          const r = c.radius * (0.45 + t * 0.95);
          const alpha = (1 - t) * 0.65;
          ctx.beginPath();
          ctx.arc(c.x, c.y, r, Math.PI * 1.12, Math.PI * 1.88);
          ctx.strokeStyle = `rgba(240, 249, 255, ${alpha.toFixed(3)})`;
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }

        for (let i = splashDroplets.length - 1; i >= 0; i -= 1) {
          const s = splashDroplets[i];
          if (!reducedMotion) {
            s.life += dtScale;
            s.x += s.vx * dtScale;
            s.y += s.vy * dtScale;
            s.vy += 0.175 * dtScale;
          }
          const t = s.life / s.maxLife;
          const surfaceHere = sampleWaveSurfaceY(s.x, baseSurfaceY, timeSec, fillRatio);
          if (t >= 1 || (s.vy > 0 && s.y > surfaceHere + 3)) {
            splashDroplets.splice(i, 1);
            continue;
          }
          const alpha = s.opacity * (1 - t * 0.85) * (1 + flashBoost * 0.45);
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(235, 248, 255, ${Math.min(0.95, alpha).toFixed(3)})`;
          ctx.fill();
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
        <>
          {/* SKY LAYER (behind UI): Overcast atmosphere, slow monsoon clouds & soft lightning */}
          <motion.div
            key="rain-sky-layer"
            data-testid="rain-atmosphere-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-0 pointer-events-none select-none z-[5] overflow-hidden"
            aria-hidden="true"
          >
            {/* Subtle cool overcast tint so station colors remain vivid */}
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
                    'radial-gradient(ellipse at center, rgba(71, 85, 105, 0.44) 0%, rgba(30, 41, 59, 0.18) 52%, transparent 78%)',
                }}
              />
              <div
                className="absolute top-3 left-[44%] w-[52%] h-48 sm:h-60 rounded-full blur-3xl"
                style={{
                  background:
                    'radial-gradient(ellipse at center, rgba(51, 65, 85, 0.46) 0%, rgba(15, 23, 42, 0.2) 55%, transparent 80%)',
                }}
              />
            </div>

            <div className="absolute -top-6 -left-[12%] w-[124%] h-[38%] opacity-60 animate-cloud-drift-reverse">
              <div
                className="absolute top-2 left-[22%] w-[44%] h-40 sm:h-52 rounded-full blur-3xl"
                style={{
                  background:
                    'radial-gradient(ellipse at center, rgba(100, 116, 139, 0.32) 0%, rgba(30, 41, 59, 0.14) 55%, transparent 78%)',
                }}
              />
              <div
                className="absolute top-0 right-[8%] w-[40%] h-44 sm:h-52 rounded-full blur-3xl"
                style={{
                  background:
                    'radial-gradient(ellipse at center, rgba(71, 85, 105, 0.36) 0%, rgba(15, 23, 42, 0.16) 55%, transparent 80%)',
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
          </motion.div>

          {/* FOREGROUND IMMERSION LAYER (z-[25], pointer-events-none):
              Raindrops, physical bottom/waterline splashes & ripples, 30-min rising water,
              refraction glass veil, underwater caustics, light shafts & micro-bubbles.
              Open TopBar dropdowns sit at z-40/z-50 cleanly above this layer. */}
          <motion.div
            key="rain-water-layer"
            ref={waterLayerRef}
            data-testid="rain-water-layer"
            data-water-fill={(INITIAL_PUDDLE_RATIO * 100).toFixed(1)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-0 pointer-events-none select-none z-[25] overflow-hidden"
            aria-hidden="true"
          >
            {/* Lightweight Optical Underwater Sheen & Depth Vignette synced dynamically to waterline */}
            <div
              ref={waterGlassRef}
              data-testid="rain-water-refraction"
              className="absolute inset-x-0 bottom-0"
              style={{
                top: `${((1 - INITIAL_PUDDLE_RATIO) * 100).toFixed(2)}%`,
                background:
                  'radial-gradient(ellipse at 50% 0%, rgba(186, 230, 253, 0.12) 0%, rgba(14, 116, 144, 0.06) 45%, rgba(6, 24, 52, 0.18) 100%)',
                boxShadow:
                  'inset 0 18px 36px rgba(125, 211, 252, 0.14), inset 0 -24px 48px rgba(4, 16, 36, 0.28)',
              }}
            />

            {/* Real-time Rain, Splashes, Ripples, Waves, Caustics & Underwater Bubbles Canvas */}
            <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block" />
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
