import type { MoodTag, ThemePalette } from '../types/radio';

interface MoodColorOverride {
  bg: string;
  accent: string;
  heroShadow: string;
  surfaceTint: string;
  surfaceElevatedTint: string;
  glowTint: string;
}

const MOOD_PALETTE_MAP: Record<MoodTag, MoodColorOverride> = {
  'night-drive': {
    bg: '#080D1A',
    accent: '#60A5FA',
    heroShadow: '#2563EB',
    surfaceTint: 'rgba(10, 18, 34, 0.78)',
    surfaceElevatedTint: 'rgba(16, 28, 52, 0.92)',
    glowTint: 'rgba(96, 165, 250, 0.24)',
  },
  nostalgia: {
    bg: '#18100B',
    accent: '#F59E0B',
    heroShadow: '#B45309',
    surfaceTint: 'rgba(26, 18, 12, 0.78)',
    surfaceElevatedTint: 'rgba(40, 27, 17, 0.92)',
    glowTint: 'rgba(245, 158, 11, 0.24)',
  },
  chill: {
    bg: '#091715',
    accent: '#2DD4BF',
    heroShadow: '#0F766E',
    surfaceTint: 'rgba(11, 27, 24, 0.78)',
    surfaceElevatedTint: 'rgba(17, 40, 36, 0.92)',
    glowTint: 'rgba(45, 212, 191, 0.24)',
  },
  'high-energy': {
    bg: '#1B0914',
    accent: '#FB7185',
    heroShadow: '#BE123C',
    surfaceTint: 'rgba(30, 12, 23, 0.78)',
    surfaceElevatedTint: 'rgba(46, 18, 34, 0.92)',
    glowTint: 'rgba(251, 113, 133, 0.26)',
  },
  morning: {
    bg: '#161309',
    accent: '#FACC15',
    heroShadow: '#CA8A04',
    surfaceTint: 'rgba(26, 22, 12, 0.78)',
    surfaceElevatedTint: 'rgba(40, 34, 18, 0.92)',
    glowTint: 'rgba(250, 204, 21, 0.24)',
  },
  focus: {
    bg: '#0B0D1D',
    accent: '#818CF8',
    heroShadow: '#4338CA',
    surfaceTint: 'rgba(14, 17, 36, 0.78)',
    surfaceElevatedTint: 'rgba(22, 27, 56, 0.92)',
    glowTint: 'rgba(129, 140, 248, 0.24)',
  },
  'desi-hustle': {
    bg: '#1A0D07',
    accent: '#FB923C',
    heroShadow: '#C2410C',
    surfaceTint: 'rgba(30, 16, 10, 0.78)',
    surfaceElevatedTint: 'rgba(46, 25, 14, 0.92)',
    glowTint: 'rgba(251, 146, 60, 0.26)',
  },
};

function relativeLuminance(hex: string): number {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return 0.5;
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const toLinear = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

/**
 * Returns a smoothly mood-transformed ThemePalette when a specific mood is active.
 * On 'all', returns the station theme's signature base palette unchanged.
 */
export function getMoodAdjustedPalette(
  basePalette: ThemePalette,
  selectedMood: MoodTag | 'all',
): ThemePalette {
  if (selectedMood === 'all') {
    return basePalette;
  }

  const override = MOOD_PALETTE_MAP[selectedMood];
  if (!override) {
    return basePalette;
  }

  const accentText = relativeLuminance(override.accent) > 0.42 ? '#0B0A09' : '#FFFFFF';

  return {
    ...basePalette,
    bg: override.bg,
    bgGradient: `radial-gradient(circle at 50% 24%, ${override.glowTint} 0%, ${override.bg} 70%)`,
    surface: override.surfaceTint,
    surfaceElevated: override.surfaceElevatedTint,
    border: `${override.accent}44`,
    accent: override.accent,
    accentText,
    heroShadow: override.heroShadow,
  };
}

export function getMoodOverlayTint(selectedMood: MoodTag | 'all'): string | null {
  if (selectedMood === 'all') return null;
  return MOOD_PALETTE_MAP[selectedMood]?.glowTint ?? null;
}
