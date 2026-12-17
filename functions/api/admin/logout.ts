import type { PagesFunctionHandler } from '../../_lib/types';
import { buildAdminSessionCookie, jsonResponse } from './_auth';

export const onRequestPost: PagesFunctionHandler = ({ request }) => {
  const clearCookie = buildAdminSessionCookie('', request.url, true);
  return jsonResponse({ ok: true }, 200, { 'Set-Cookie': clearCookie });
};
