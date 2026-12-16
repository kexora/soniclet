import type { MoodTag } from '../../src/types/radio';
import { extractPlaylistId } from '../../src/utils/playlistParser';
import { jsonResponse } from '../_lib/adminCore';
import type { PagesFunctionHandler } from '../_lib/types';
import { resolveYouTubePlaylist } from '../_lib/youtubeFetcher';

export const onRequestGet: PagesFunctionHandler = async ({ request, env }) => {
  const url = new URL(request.url);
  const rawInput = url.searchParams.get('urlOrId') ?? '';
  const explicitLanguage = url.searchParams.get('language') ?? undefined;
  const rawMood = url.searchParams.get('mood') ?? undefined;
  const explicitMood = rawMood && rawMood !== 'all' ? (rawMood as MoodTag) : undefined;
  const playlistId = extractPlaylistId(rawInput);

  if (!playlistId) {
    return jsonResponse(
      {
        error:
          'Invalid YouTube or YT Music playlist link. Paste a URL containing ?list=... or a valid playlist ID.',
      },
      400,
    );
  }

  try {
    const result = await resolveYouTubePlaylist(
      playlistId,
      env.YOUTUBE_API_KEY,
      explicitLanguage,
      explicitMood,
    );
    return jsonResponse(result, 200);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to fetch playlist.';
    return jsonResponse({ error: message, playlistId }, 422);
  }
};
