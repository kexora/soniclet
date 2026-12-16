import type { MoodTag, TrackItem } from '../../src/types/radio';
import {
  extractYtInitialDataTracks,
  formatDurationSeconds,
  inferTrackLanguage,
  inferTrackMoods,
  parseIsoDurationToSeconds,
  parseYouTubeRssFeed,
} from '../../src/utils/playlistParser';

const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36';

export async function fetchWithTimeout(url: string, timeoutMs = 8000): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': USER_AGENT,
        'Accept-Language': 'en-US,en;q=0.9',
      },
    });
  } finally {
    clearTimeout(timer);
  }
}

async function fetchFromYouTubeDataApi(
  playlistId: string,
  apiKey: string,
  explicitLanguage?: string,
  explicitMood?: MoodTag,
): Promise<{ playlistTitle: string | null; tracks: TrackItem[] } | null> {
  const playlistMetaUrl = `https://www.googleapis.com/youtube/v3/playlists?part=snippet&id=${encodeURIComponent(
    playlistId,
  )}&key=${encodeURIComponent(apiKey)}`;
  const itemsUrl = `https://www.googleapis.com/youtube/v3/playlistItems?part=snippet,contentDetails&maxResults=50&playlistId=${encodeURIComponent(
    playlistId,
  )}&key=${encodeURIComponent(apiKey)}`;

  const [metaRes, itemsRes] = await Promise.all([
    fetchWithTimeout(playlistMetaUrl),
    fetchWithTimeout(itemsUrl),
  ]);

  if (!itemsRes.ok) {
    return null;
  }

  const metaJson = metaRes.ok
    ? ((await metaRes.json()) as { items?: Array<{ snippet?: { title?: string } }> })
    : { items: [] };
  const itemsJson = (await itemsRes.json()) as {
    items?: Array<{
      snippet?: {
        title?: string;
        videoOwnerChannelTitle?: string;
        thumbnails?: { high?: { url?: string }; medium?: { url?: string } };
      };
      contentDetails?: { videoId?: string };
    }>;
  };

  const rawItems = (itemsJson.items ?? []).filter(
    (it) =>
      it.contentDetails?.videoId &&
      it.snippet?.title !== 'Private video' &&
      it.snippet?.title !== 'Deleted video',
  );
  if (rawItems.length === 0) return null;

  const videoIds = rawItems
    .map((it) => it.contentDetails?.videoId)
    .filter((id): id is string => Boolean(id))
    .slice(0, 50);

  const durationMap = new Map<string, number>();
  if (videoIds.length > 0) {
    const videosUrl = `https://www.googleapis.com/youtube/v3/videos?part=contentDetails&id=${encodeURIComponent(
      videoIds.join(','),
    )}&key=${encodeURIComponent(apiKey)}`;
    const vidRes = await fetchWithTimeout(videosUrl);
    if (vidRes.ok) {
      const vidJson = (await vidRes.json()) as {
        items?: Array<{ id?: string; contentDetails?: { duration?: string } }>;
      };
      for (const v of vidJson.items ?? []) {
        if (v.id && v.contentDetails?.duration) {
          durationMap.set(v.id, parseIsoDurationToSeconds(v.contentDetails.duration));
        }
      }
    }
  }

  const tracks: TrackItem[] = rawItems.map((it, idx) => {
    const vid = it.contentDetails?.videoId ?? '';
    const durSec = durationMap.get(vid) || 225;
    const title = it.snippet?.title ?? `Track ${idx + 1}`;
    const artist = (it.snippet?.videoOwnerChannelTitle ?? 'YouTube Music').replace(/ - Topic$/, '');
    const inferredMoods = inferTrackMoods(title, artist);
    return {
      id: `api-${vid}-${idx}`,
      videoId: vid,
      title,
      artist,
      durationSec: durSec,
      durationLabel: formatDurationSeconds(durSec),
      thumbnail: it.snippet?.thumbnails?.high?.url ?? it.snippet?.thumbnails?.medium?.url,
      language: inferTrackLanguage(title, artist, explicitLanguage),
      moods: explicitMood
        ? Array.from(new Set([explicitMood, ...inferredMoods]))
        : inferredMoods,
    };
  });

  return {
    playlistTitle: metaJson.items?.[0]?.snippet?.title ?? null,
    tracks,
  };
}

export async function resolveYouTubePlaylist(
  playlistId: string,
  youtubeApiKey?: string,
  explicitLanguage?: string,
  explicitMood?: MoodTag,
): Promise<{
  playlistId: string;
  playlistTitle: string | null;
  source: 'youtube-api-v3' | 'yt-html' | 'yt-rss';
  tracks: TrackItem[];
}> {
  const apiKey = youtubeApiKey?.trim();
  if (apiKey) {
    try {
      const apiResult = await fetchFromYouTubeDataApi(
        playlistId,
        apiKey,
        explicitLanguage,
        explicitMood,
      );
      if (apiResult && apiResult.tracks.length > 0) {
        return {
          playlistId,
          playlistTitle: apiResult.playlistTitle,
          source: 'youtube-api-v3',
          tracks: apiResult.tracks,
        };
      }
    } catch {
      // Fall through to HTML/RSS parser
    }
  }

  try {
    const htmlRes = await fetchWithTimeout(
      `https://www.youtube.com/playlist?list=${encodeURIComponent(playlistId)}`,
      8500,
    );
    if (htmlRes.ok) {
      const html = await htmlRes.text();
      const parsed = extractYtInitialDataTracks(html, explicitLanguage, explicitMood);
      if (parsed.tracks.length > 0) {
        return {
          playlistId,
          playlistTitle: parsed.playlistTitle,
          source: 'yt-html',
          tracks: parsed.tracks,
        };
      }
    }
  } catch {
    // Fall through to RSS
  }

  const rssRes = await fetchWithTimeout(
    `https://www.youtube.com/feeds/videos.xml?playlist_id=${encodeURIComponent(playlistId)}`,
    7000,
  );
  if (rssRes.ok) {
    const xml = await rssRes.text();
    const parsed = parseYouTubeRssFeed(xml, explicitLanguage, explicitMood);
    if (parsed.tracks.length > 0) {
      return {
        playlistId,
        playlistTitle: parsed.playlistTitle,
        source: 'yt-rss',
        tracks: parsed.tracks,
      };
    }
  }

  throw new Error(
    'Could not fetch tracks from this playlist. Make sure the YT Music playlist is Public or Unlisted (not Private), or configure YOUTUBE_API_KEY.',
  );
}

export async function fetchYouTubeOembedBatch(
  rawIds: unknown[],
): Promise<Record<string, { title: string; artist: string; thumbnail: string }>> {
  const uniqueIds = Array.from(
    new Set(
      rawIds
        .map((id) => String(id ?? '').trim())
        .filter((id) => /^[a-zA-Z0-9_-]{6,32}$/.test(id)),
    ),
  ).slice(0, 40);

  const items: Record<string, { title: string; artist: string; thumbnail: string }> = {};
  if (uniqueIds.length === 0) return items;

  const concurrency = 6;
  for (let i = 0; i < uniqueIds.length; i += concurrency) {
    const batch = uniqueIds.slice(i, i + concurrency);
    await Promise.all(
      batch.map(async (videoId) => {
        try {
          const url = `https://www.youtube.com/oembed?url=${encodeURIComponent(
            `https://www.youtube.com/watch?v=${videoId}`,
          )}&format=json`;
          const oRes = await fetchWithTimeout(url, 4500);
          if (!oRes.ok) return;
          const data = (await oRes.json()) as {
            title?: string;
            author_name?: string;
            thumbnail_url?: string;
          };
          if (data.title) {
            items[videoId] = {
              title: data.title.trim(),
              artist: (data.author_name ?? 'YouTube Music').replace(/ - Topic$/, '').trim(),
              thumbnail: data.thumbnail_url || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
            };
          }
        } catch {
          // Skip unreachable oEmbed entry gracefully
        }
      }),
    );
  }

  return items;
}
