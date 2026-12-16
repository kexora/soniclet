import { buildAdminSessionCookie, jsonResponse } from '../../_lib/adminCore';
import type { PagesFunctionHandler } from '../../_lib/types';

export const onRequestPost: PagesFunctionHandler = ({ request }) => {
  const clearCookie = buildAdminSessionCookie('', request.url, true);
  return jsonResponse({ ok: true }, 200, { 'Set-Cookie': clearCookie });
};
