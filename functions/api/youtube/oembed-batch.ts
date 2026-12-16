import { jsonResponse } from '../../_lib/adminCore';
import type { PagesFunctionHandler } from '../../_lib/types';
import { fetchYouTubeOembedBatch } from '../../_lib/youtubeFetcher';

export const onRequestPost: PagesFunctionHandler = async ({ request }) => {
  let body: { videoIds?: unknown };
  try {
    body = (await request.json()) as { videoIds?: unknown };
  } catch {
    return jsonResponse({ items: {} });
  }

  const rawIds = Array.isArray(body?.videoIds) ? body.videoIds : [];
  const items = await fetchYouTubeOembedBatch(rawIds);
  return jsonResponse({ items });
};
