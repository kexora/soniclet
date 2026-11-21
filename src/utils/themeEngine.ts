import { THEMES, THEME_MAP } from '../data/themes';
import type {
  MoodTag,
  ThemeConfig,
  ThemeId,
  ThemePlaylistOverride,
  TimePeriod,
  TrackItem,
  UserPreferences,
} from '../types/radio';
import { inferTrackLanguage, inferTrackMoods, resolveEffectiveLanguage } from './playlistParser';

export function getTimePeriod(hour: number): TimePeriod {
  const h = ((Math.floor(hour) % 24) + 24) % 24;
  if (h >= 6 && h < 12) return 'morning';
  if (h >= 12 && h < 18) return 'workday';
  if (h >= 18 && h < 22) return 'evening';
  return 'lateNight';
}

export function scoreThemeForPreferences(
  theme: ThemeConfig,
  prefs: UserPreferences,
  currentHour: number,
  activeMoodFilter?: MoodTag | 'all',
): number {
  let score = prefs.themeAffinities[theme.id] ?? 5;

  // Mood matches give strong preference boost
  for (const mood of theme.moods) {
    if (prefs.selectedMoods.includes(mood)) {
      score += 4;
    }
    if (activeMoodFilter && activeMoodFilter !== 'all' && mood === activeMoodFilter) {
      score += 8;
    }
  }

  // Time-of-day alignment boost
  const period = getTimePeriod(currentHour);
  if (prefs.timeSlots[period] === theme.id) {
    score += 5;
  } else if (theme.bestTimePeriod === period) {
    score += 2;
  }

  return score;
}

export interface AutoSwitchResult {
  nextThemeId: ThemeId;
  reason: string;
}

/**
 * Evaluates whether the theme should automatically switch based on user preferences.
 * Returns null if no switch should happen yet.
 */
export function selectNextAutoTheme(
  prefs: UserPreferences,
  currentThemeId: ThemeId,
  currentHour: number,
  tracksPlayedInTheme: number,
  activeMoodFilter?: MoodTag | 'all',
): AutoSwitchResult | null {
  if (!prefs.autoSwitchEnabled) {
    return null;
  }

  const candidateIds =
    prefs.preferredThemeIds.length > 0 ? prefs.preferredThemeIds : THEMES.map((t) => t.id);

  if (prefs.autoSwitchMode === 'smart-clock') {
    const period = getTimePeriod(currentHour);
    const scheduledId = prefs.timeSlots[period];
    if (scheduledId && scheduledId !== currentThemeId && candidateIds.includes(scheduledId)) {
      return {
        nextThemeId: scheduledId,
        reason: `Switched for ${period === 'lateNight' ? 'Late Night' : period} schedule`,
      };
    }
    return null;
  }

  if (prefs.autoSwitchMode === 'every-n-tracks') {
    const threshold = Math.max(1, prefs.tracksPerSwitch);
    if (tracksPlayedInTheme < threshold) {
      return null;
    }

    if (candidateIds.length <= 1) {
      return null;
    }

    // If a specific mood filter is active, prefer cycling through themes matching that mood
    const moodCandidates =
      activeMoodFilter && activeMoodFilter !== 'all'
        ? candidateIds.filter((id) => THEME_MAP[id]?.moods.includes(activeMoodFilter))
        : [];
    const pool = moodCandidates.length > 1 ? moodCandidates : candidateIds;

    const currentIdx = pool.indexOf(currentThemeId);
    const nextIdx = currentIdx === -1 ? 0 : (currentIdx + 1) % pool.length;
    const nextThemeId = pool[nextIdx];
    if (nextThemeId === currentThemeId) return null;

    return {
      nextThemeId,
      reason: `Auto-rotated after ${threshold} song${threshold > 1 ? 's' : ''}`,
    };
  }

  // mood-affinity mode: pick the highest-scoring preferred theme that isn't current once threshold is met
  const threshold = Math.max(1, prefs.tracksPerSwitch);
  if (tracksPlayedInTheme < threshold) {
    return null;
  }

  const others = candidateIds.filter((id) => id !== currentThemeId);
  if (others.length === 0) return null;

  let bestId = others[0];
  let bestScore = -Infinity;
  for (const id of others) {
    const theme = THEME_MAP[id];
    if (!theme) continue;
    const score = scoreThemeForPreferences(theme, prefs, currentHour, activeMoodFilter);
    if (score > bestScore) {
      bestScore = score;
      bestId = id;
    }
  }

  return {
    nextThemeId: bestId,
    reason: `Matched your mood & affinity preferences`,
  };
}

/**
 * Updates theme affinity score when user likes, dwells on, or skips a song in a theme.
 */
export function recordThemeFeedback(
  prefs: UserPreferences,
  themeId: ThemeId,
  action: 'like' | 'skip' | 'dwell',
): UserPreferences {
  const currentScore = prefs.themeAffinities[themeId] ?? 5;
  const delta = action === 'like' ? 2 : action === 'dwell' ? 1 : -1;
  const nextScore = Math.max(1, Math.min(20, currentScore + delta));

  return {
    ...prefs,
    themeAffinities: {
      ...prefs.themeAffinities,
      [themeId]: nextScore,
    },
  };
}

export function getTrackEffectiveMoods(track: TrackItem, fallbackMoods: MoodTag[]): MoodTag[] {
  if (track.moods && track.moods.length > 0) {
    return track.moods;
  }
  return inferTrackMoods(track.title, track.artist, fallbackMoods);
}

/**
 * Returns mood counts strictly scoped to the current theme's configured moods
 * and its actual playable tracks (never leaking moods from other themes).
 */
export function getAvailableMoodsForTracks(
  tracks: TrackItem[],
  themeMoods: MoodTag[],
): Array<{ mood: MoodTag; count: number }> {
  const allowedSet = new Set<MoodTag>(themeMoods);
  const scopedCounts = new Map<MoodTag, number>();
  const rawCounts = new Map<MoodTag, number>();

  for (const track of tracks) {
    const moods = getTrackEffectiveMoods(track, themeMoods);
    for (const m of moods) {
      rawCounts.set(m, (rawCounts.get(m) ?? 0) + 1);
      if (allowedSet.size === 0 || allowedSet.has(m)) {
        scopedCounts.set(m, (scopedCounts.get(m) ?? 0) + 1);
      }
    }
  }

  // Prefer moods that belong strictly to this theme's configured moods and have songs
  if (scopedCounts.size > 0) {
    return Array.from(scopedCounts.entries())
      .map(([mood, count]) => ({ mood, count }))
      .sort((a, b) => b.count - a.count);
  }

  // If this theme has songs whose tags fall outside themeMoods, show only this theme's own song moods
  if (rawCounts.size > 0) {
    return Array.from(rawCounts.entries())
      .map(([mood, count]) => ({ mood, count }))
      .sort((a, b) => b.count - a.count);
  }

  // If no songs are loaded yet, still only expose this theme's own configured moods
  return themeMoods.map((mood) => ({ mood, count: 0 }));
}

/**
 * Returns a high-entropy random integer in [0, maxExclusive).
 * Uses Web Crypto when available so every visitor gets an independent shuffle order.
 */
function secureRandomInt(maxExclusive: number): number {
  if (maxExclusive <= 1) return 0;
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.getRandomValues === 'function') {
    const buf = new Uint32Array(1);
    const limit = Math.floor(0x100000000 / maxExclusive) * maxExclusive;
    let value = 0;
    do {
      globalThis.crypto.getRandomValues(buf);
      value = buf[0];
    } while (value >= limit);
    return value % maxExclusive;
  }
  return Math.floor(Math.random() * maxExclusive);
}

/**
 * Unbiased Fisher-Yates shuffle so every user hears tracks in a unique random sequence.
 * Optionally avoids placing a specific track ID at index 0 (prevents back-to-back repeat on loop).
 */
export function shuffleTracksForListener<T extends { id?: string; videoId?: string }>(
  tracks: T[],
  avoidFirstKey?: string,
): T[] {
  if (tracks.length <= 1) return [...tracks];
  const copy = [...tracks];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = secureRandomInt(i + 1);
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }

  if (avoidFirstKey) {
    const firstKey = copy[0]?.id ?? copy[0]?.videoId;
    if (firstKey && firstKey === avoidFirstKey) {
      const swapIdx = 1 + secureRandomInt(copy.length - 1);
      const tmp = copy[0];
      copy[0] = copy[swapIdx];
      copy[swapIdx] = tmp;
    }
  }

  return copy;
}

/**
 * Dynamically filters a theme's tracks by selected language and mood without ever leaving
 * the selected theme or violating an explicitly chosen language when tracks exist in it.
 */
export function filterTracksDynamically(
  tracks: TrackItem[],
  themeMoods: MoodTag[],
  requestedLanguage: string | 'all',
  requestedMood: MoodTag | 'all',
): {
  tracks: TrackItem[];
  effectiveLanguage: string | 'all';
  effectiveMood: MoodTag | 'all';
  usedFallback: boolean;
} {
  const effectiveLanguage = resolveEffectiveLanguage(tracks, requestedLanguage);

  const matchesLang = (t: TrackItem) => {
    if (effectiveLanguage === 'all') return true;
    const lang = t.language?.trim() || inferTrackLanguage(t.title, t.artist);
    return lang.toLowerCase() === effectiveLanguage.toLowerCase();
  };

  const matchesMood = (t: TrackItem) => {
    if (requestedMood === 'all') return true;
    return getTrackEffectiveMoods(t, themeMoods).includes(requestedMood);
  };

  const exact = tracks.filter((t) => matchesLang(t) && matchesMood(t));
  if (exact.length > 0) {
    return {
      tracks: exact,
      effectiveLanguage,
      effectiveMood: requestedMood,
      usedFallback: false,
    };
  }

  // Fallback 1: strictly stay inside the selected language (never play another language if chosen)
  if (effectiveLanguage !== 'all') {
    const langOnly = tracks.filter(matchesLang);
    if (langOnly.length > 0) {
      return {
        tracks: langOnly,
        effectiveLanguage,
        effectiveMood: 'all',
        usedFallback: true,
      };
    }
  }

  // Fallback 2: match mood across all languages inside this theme when no language lock applies
  if (requestedMood !== 'all') {
    const moodOnly = tracks.filter(matchesMood);
    if (moodOnly.length > 0) {
      return {
        tracks: moodOnly,
        effectiveLanguage: 'all',
        effectiveMood: requestedMood,
        usedFallback: true,
      };
    }
  }

  return {
    tracks,
    effectiveLanguage: 'all',
    effectiveMood: 'all',
    usedFallback: requestedLanguage !== 'all' || requestedMood !== 'all',
  };
}

/**
 * Finds the best matching theme when a user selects a Mood dynamically.
 * Keeps current theme if it has matching tracks, otherwise jumps to the highest-scoring matching station.
 */
export function findBestThemeForMood(
  themes: ThemeConfig[],
  overrides: Partial<Record<ThemeId, ThemePlaylistOverride>>,
  prefs: UserPreferences,
  currentThemeId: ThemeId,
  mood: MoodTag,
): ThemeId {
  const currentTheme = themes.find((t) => t.id === currentThemeId);
  if (currentTheme) {
    const currentTracks =
      overrides[currentTheme.id]?.tracks?.length
        ? overrides[currentTheme.id]!.tracks
        : currentTheme.seedTracks;
    const hasTrackMatch = currentTracks.some((t) =>
      getTrackEffectiveMoods(t, currentTheme.moods).includes(mood),
    );
    if (hasTrackMatch) {
      return currentTheme.id;
    }
  }

  let bestId = currentThemeId;
  let bestScore = -Infinity;

  for (const theme of themes) {
    const themeTracks =
      overrides[theme.id]?.tracks?.length ? overrides[theme.id]!.tracks : theme.seedTracks;
    const trackMatches = themeTracks.filter((t) =>
      getTrackEffectiveMoods(t, theme.moods).includes(mood),
    ).length;
    const themeSupportsMood = theme.moods.includes(mood);

    if (trackMatches === 0 && !themeSupportsMood) continue;

    const score =
      trackMatches * 10 +
      (themeSupportsMood ? 15 : 0) +
      (prefs.themeAffinities[theme.id] ?? 5);

    if (score > bestScore) {
      bestScore = score;
      bestId = theme.id;
    }
  }

  return bestId;
}
