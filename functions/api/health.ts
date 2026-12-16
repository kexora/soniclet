import { jsonResponse } from '../_lib/adminCore';
import type { PagesFunctionHandler } from '../_lib/types';

export const onRequestGet: PagesFunctionHandler = ({ env }) => {
  return jsonResponse({
    ok: true,
    runtime: 'cloudflare-pages',
    hasPresenceWs: false,
    hasYouTubeApiKey: Boolean(env.YOUTUBE_API_KEY?.trim()),
  });
};
