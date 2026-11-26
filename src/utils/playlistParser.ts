import type { MoodTag, TrackItem } from '../types/radio';

const PLAYLIST_ID_PATTERN = /^[A-Za-z0-9_-]{10,128}$/;
const RAW_PLAYLIST_ID_PATTERN = /^(?:PL|RD|OL|UU|LL|FL|WL|CL)[A-Za-z0-9_-]{8,126}$/;
const VIDEO_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/;

/**
 * Infers primary track language from title/artist metadata unless an explicit tag is supplied.
 */
export function inferTrackLanguage(
  title: string,
  artist: string,
  explicitLanguage?: string,
): string {
  const cleanedExplicit = explicitLanguage?.trim();
  if (cleanedExplicit && cleanedExplicit.toLowerCase() !== 'auto') {
    return cleanedExplicit;
  }

  const hay = `${title} ${artist}`.toLowerCase();

  if (
    /bhojpuri|pawan singh|khesari|nirahua|lollipop lagelu|raja ji|nun roti|theek hai|silpi raj|shilpi raj|amarpali/.test(
      hay,
    )
  ) {
    return 'Bhojpuri';
  }

  if (
    /punjabi|ap dhillon|gurinder gill|diljit|sidhu|moose wala|karan aujla|shubh|pasoori|brown munde|kala chashma|ali sethi|shae gill|yo yo honey/.test(
      hay,
    )
  ) {
    return 'Punjabi';
  }

  if (/haryanvi|sapna choudhary|gajban|52 gaj|desi desi/.test(hay)) {
    return 'Haryanvi';
  }

  if (
    /lofi studio|beats to relax|chillhop|english|ambient|instrumental|study beats|midnight focus radio/.test(
      hay,
    )
  ) {
    return 'English';
  }

  return 'Hindi';
}

/**
 * Infers matching mood tags from track title/artist metadata.
 */
export function inferTrackMoods(
  title: string,
  artist: string,
  fallbackMoods: MoodTag[] = ['relaxed'],
): MoodTag[] {
  const hay = `${title} ${artist}`.toLowerCase();
  const inferred = new Set<MoodTag>();

  if (/breakup|bewafa|judai|tadap|channa mereya|dhoka|alvida|tanha|jhanjhariya|toota|dil tod/.test(hay)) {
    inferred.add('breakup');
  }
  if (/sad|dard|babul|bidai|rona|aansu|gham|khairiyat|agar tum saath|tum hi ho|yaad|tanha/.test(hay)) {
    inferred.add('sad');
  }
  if (/pyar|pyaar|ishq|mohabbat|dil|sanam|mehboob|saamne|nain|pehla nasha|kesariya|chaahat|romantic|love|aashiqui/.test(hay)) {
    inferred.add('romantic');
  }
  if (/party|disco|dance|dj|nachle|kajra|balle balle|dhol|bolo ta ra|muqabala|bass|item|bhojpuri|lollipop|kala chashma/.test(hay)) {
    inferred.add('party');
  }
  if (/energetic|energy|pump|hustle|brown munde|khiladi|gaddi|rangeela|balle|dholak|beat|remix|power/.test(hay)) {
    inferred.add('energetic');
  }
  if (/flirt|aankh maare|goli maare|choli|ole ole|husn|mast|chamiya|dilbar|nakhra|lahariya|makaiya|raja ji|thumka|lehenga|लहंगा/.test(hay)) {
    inferred.add('flirty');
  }
  if (/happy|khush|smile|soni|mela|holi|celebrat|bhangra|shava|chai|morning|subah|jolly/.test(hay)) {
    inferred.add('happy');
  }
  if (/lofi|chill|relax|calm|peace|kun faya|iktara|acoustic|unplugged|sooth|ambient|sukoon/.test(hay)) {
    inferred.add('relaxed');
  }

  if (inferred.size === 0) {
    for (const m of fallbackMoods) inferred.add(m);
  }
  return Array.from(inferred);
}

/**
 * Returns sorted list of distinct languages present in a theme's track list.
 */
export function getAvailableLanguages(
  tracks: TrackItem[],
): Array<{ language: string; count: number }> {
  const counts = new Map<string, number>();
  for (const track of tracks) {
    const lang = track.language?.trim() || inferTrackLanguage(track.title, track.artist);
    counts.set(lang, (counts.get(lang) ?? 0) + 1);
  }
  return Array.from(counts.entries())
    .map(([language, count]) => ({ language, count }))
    .sort((a, b) => b.count - a.count || a.language.localeCompare(b.language));
}

/**
 * Ensures requested language filter stays valid for the active theme's track list.
 */
export function resolveEffectiveLanguage(
  tracks: TrackItem[],
  requestedLanguage: string | 'all',
): string | 'all' {
  const available = getAvailableLanguages(tracks);
  if (available.length <= 1 || requestedLanguage === 'all') {
    return 'all';
  }
  const exists = available.some(
    (item) => item.language.toLowerCase() === requestedLanguage.toLowerCase(),
  );
  return exists ? available.find((item) => item.language.toLowerCase() === requestedLanguage.toLowerCase())!.language : 'all';
}

/**
 * Extracts a YouTube / YouTube Music playlist ID from a full URL or raw ID.
 */
export function extractPlaylistId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  if (RAW_PLAYLIST_ID_PATTERN.test(trimmed)) {
    return trimmed;
  }

  try {
    const normalized = trimmed.startsWith('http') ? trimmed : `https://${trimmed}`;
    const url = new URL(normalized);
    const listParam = url.searchParams.get('list');
    if (listParam && PLAYLIST_ID_PATTERN.test(listParam)) {
      return listParam;
    }
  } catch {
    // Fall through to regex extraction
  }

  const match = trimmed.match(/[?&]list=([A-Za-z0-9_-]{10,128})/);
  if (match && match[1]) {
    return match[1];
  }

  return null;
}

/**
 * Extracts all unique YouTube / YouTube Music playlist IDs from text containing
 * one or multiple playlist URLs or raw playlist IDs (newline, space, or comma separated).
 */
export function extractMultiplePlaylistIds(input: string): string[] {
  const seen = new Set<string>();
  const results: string[] = [];
  if (!input.trim()) return results;

  const tokens = input
    .split(/[\r\n,\s;]+/)
    .map((tok) => tok.trim().replace(/^["'<(]+|["'>)]+$/g, ''))
    .filter(Boolean);

  for (const token of tokens) {
    const id = extractPlaylistId(token);
    if (id && !seen.has(id)) {
      seen.add(id);
      results.push(id);
    }
  }
  return results;
}

/**
 * Separates standalone playlist URLs / raw playlist IDs from individual video lines
 * when users paste mixed content into the bulk links box.
 */
export function splitBulkInputIntoPlaylistsAndVideos(input: string): {
  playlistIds: string[];
  remainingText: string;
} {
  const playlistIds: string[] = [];
  const seenPlaylists = new Set<string>();
  const remainingLines: string[] = [];

  for (const rawLine of input.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;

    // Lines with pipe metadata (Title | Artist | URL) stay as video lines
    if (line.includes('|')) {
      remainingLines.push(line);
      continue;
    }

    const tokens = line.split(/[\s,]+/).filter(Boolean);
    const keptTokens: string[] = [];

    for (const token of tokens) {
      const cleaned = token.replace(/^["'<(]+|["'>)]+$/g, '');
      const hasVideoId = Boolean(extractVideoId(cleaned));
      const playlistId = extractPlaylistId(cleaned);
      const isDedicatedPlaylistLink =
        Boolean(playlistId) &&
        (!hasVideoId || /\/playlist\b/i.test(cleaned));

      if (isDedicatedPlaylistLink && playlistId) {
        if (!seenPlaylists.has(playlistId)) {
          seenPlaylists.add(playlistId);
          playlistIds.push(playlistId);
        }
      } else {
        keptTokens.push(token);
      }
    }

    if (keptTokens.length > 0) {
      remainingLines.push(keptTokens.join(' '));
    }
  }

  return {
    playlistIds,
    remainingText: remainingLines.join('\n'),
  };
}

/**
 * Extracts an 11-character YouTube video ID from a URL or raw ID.
 */
export function extractVideoId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  if (VIDEO_ID_PATTERN.test(trimmed)) return trimmed;

  try {
    const normalized = trimmed.startsWith('http') ? trimmed : `https://${trimmed}`;
    const url = new URL(normalized);
    const vParam = url.searchParams.get('v');
    if (vParam && VIDEO_ID_PATTERN.test(vParam)) return vParam;
    if (url.hostname === 'youtu.be') {
      const seg = url.pathname.replace(/^\//, '').split('/')[0];
      if (seg && VIDEO_ID_PATTERN.test(seg)) return seg;
    }
  } catch {
    // Ignore malformed URLs
  }

  return null;
}

export function formatDurationSeconds(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function parseIsoDurationToSeconds(iso: string): number {
  const match = iso.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/);
  if (!match) return 0;
  const hours = Number(match[1] ?? 0);
  const minutes = Number(match[2] ?? 0);
  const seconds = Number(match[3] ?? 0);
  return hours * 3600 + minutes * 60 + seconds;
}

export function parseDurationLabelToSeconds(label: string): number {
  const parts = label
    .trim()
    .split(':')
    .map((p) => Number(p));
  if (parts.some((n) => Number.isNaN(n) || n < 0)) return 210;
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return 210;
}

interface RawPlaylistRendererItem {
  playlistVideoRenderer?: {
    videoId?: string;
    title?: { runs?: Array<{ text?: string }>; simpleText?: string };
    shortBylineText?: { runs?: Array<{ text?: string }> };
    lengthText?: { simpleText?: string };
    lengthSeconds?: string;
    thumbnail?: { thumbnails?: Array<{ url?: string }> };
  };
}

/**
 * Extracts playlist title and tracks from YouTube playlist HTML containing ytInitialData.
 */
export function extractYtInitialDataTracks(
  html: string,
  explicitLanguage?: string,
  explicitMood?: MoodTag,
): {
  playlistTitle: string | null;
  tracks: TrackItem[];
} {
  const marker = 'var ytInitialData = ';
  const startIdx = html.indexOf(marker);
  const altMarker = 'window["ytInitialData"] = ';
  const effectiveIdx = startIdx !== -1 ? startIdx + marker.length : html.indexOf(altMarker) + altMarker.length;

  if (startIdx === -1 && html.indexOf(altMarker) === -1) {
    return { playlistTitle: null, tracks: [] };
  }

  // Walk JSON braces cleanly
  let depth = 0;
  let inString = false;
  let escaped = false;
  let jsonEnd = -1;

  for (let i = effectiveIdx; i < html.length; i++) {
    const ch = html[i];
    if (escaped) {
      escaped = false;
      continue;
    }
    if (ch === '\\' && inString) {
      escaped = true;
      continue;
    }
    if (ch === '"') {
      inString = !inString;
      continue;
    }
    if (inString) continue;
    if (ch === '{') depth++;
    else if (ch === '}') {
      depth--;
      if (depth === 0) {
        jsonEnd = i + 1;
        break;
      }
    }
  }

  if (jsonEnd === -1) {
    return { playlistTitle: null, tracks: [] };
  }

  try {
    const data = JSON.parse(html.slice(effectiveIdx, jsonEnd));
    const playlistTitle: string | null =
      data?.metadata?.playlistMetadataRenderer?.title ??
      data?.header?.playlistHeaderRenderer?.title?.simpleText ??
      null;

    const tabs = data?.contents?.twoColumnBrowseResultsRenderer?.tabs ?? [];
    const primaryTab = tabs[0]?.tabRenderer?.content;
    const sectionContents = primaryTab?.sectionListRenderer?.contents ?? [];
    const itemSection = sectionContents[0]?.itemSectionRenderer?.contents ?? [];
    const videoList: RawPlaylistRendererItem[] =
      itemSection[0]?.playlistVideoListRenderer?.contents ?? [];

    const tracks: TrackItem[] = [];
    for (let idx = 0; idx < videoList.length; idx++) {
      const item = videoList[idx]?.playlistVideoRenderer;
      if (!item?.videoId) continue;

      const title =
        item.title?.runs?.map((r) => r.text ?? '').join('') ||
        item.title?.simpleText ||
        `Track ${idx + 1}`;
      const artist =
        item.shortBylineText?.runs?.map((r) => r.text ?? '').join('') || 'YouTube Music';
      const durationSec = item.lengthSeconds
        ? Number(item.lengthSeconds)
        : item.lengthText?.simpleText
          ? parseDurationLabelToSeconds(item.lengthText.simpleText)
          : 210;
      const thumbs = item.thumbnail?.thumbnails ?? [];
      const thumbnail = thumbs[thumbs.length - 1]?.url;

      const inferredMoods = inferTrackMoods(title, artist);
      tracks.push({
        id: `yt-${item.videoId}-${idx}`,
        videoId: item.videoId,
        title,
        artist,
        durationSec: Number.isFinite(durationSec) && durationSec > 0 ? durationSec : 210,
        durationLabel:
          item.lengthText?.simpleText ?? formatDurationSeconds(durationSec || 210),
        thumbnail,
        language: inferTrackLanguage(title, artist, explicitLanguage),
        moods: explicitMood
          ? Array.from(new Set<MoodTag>([explicitMood, ...inferredMoods]))
          : inferredMoods,
      });
    }

    return { playlistTitle, tracks };
  } catch {
    return { playlistTitle: null, tracks: [] };
  }
}

/**
 * Parses YouTube public RSS playlist XML feed into tracks.
 */
export function parseYouTubeRssFeed(
  xml: string,
  explicitLanguage?: string,
  explicitMood?: MoodTag,
): {
  playlistTitle: string | null;
  tracks: TrackItem[];
} {
  const feedTitleMatch = xml.match(/<feed[^>]*>[\s\S]*?<title>([\s\S]*?)<\/title>/);
  const playlistTitle = feedTitleMatch ? decodeXmlEntities(feedTitleMatch[1].trim()) : null;

  const entries = xml.match(/<entry>[\s\S]*?<\/entry>/g) ?? [];
  const tracks: TrackItem[] = [];

  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i];
    const vidMatch = entry.match(/<yt:videoId>([^<]+)<\/yt:videoId>/);
    const titleMatch = entry.match(/<title>([\s\S]*?)<\/title>/);
    const authorMatch = entry.match(/<author>\s*<name>([\s\S]*?)<\/name>/);
    const thumbMatch = entry.match(/<media:thumbnail[^>]*url="([^"]+)"/);

    if (!vidMatch?.[1]) continue;

    const title = titleMatch?.[1] ? decodeXmlEntities(titleMatch[1].trim()) : `Track ${i + 1}`;
    const artist = authorMatch?.[1] ? decodeXmlEntities(authorMatch[1].trim()) : 'YouTube Music';

    const inferredMoods = inferTrackMoods(title, artist);
    tracks.push({
      id: `rss-${vidMatch[1]}-${i}`,
      videoId: vidMatch[1].trim(),
      title,
      artist,
      durationSec: 225,
      durationLabel: '3:45',
      thumbnail: thumbMatch?.[1],
      language: inferTrackLanguage(title, artist, explicitLanguage),
      moods: explicitMood
        ? Array.from(new Set<MoodTag>([explicitMood, ...inferredMoods]))
        : inferredMoods,
    });
  }

  return { playlistTitle, tracks };
}

function decodeXmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}
