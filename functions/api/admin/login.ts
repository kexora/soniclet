import {
  buildAdminSessionCookie,
  jsonResponse,
  signAdminSessionToken,
  verifyAdminCredentials,
} from '../../_lib/adminCore';
import type { PagesFunctionHandler } from '../../_lib/types';

export const onRequestPost: PagesFunctionHandler = async ({ request, env }) => {
  let body: { adminId?: unknown; password?: unknown };
  try {
    body = (await request.json()) as { adminId?: unknown; password?: unknown };
  } catch {
    return jsonResponse({ error: 'Invalid JSON request body.' }, 400);
  }

  const adminId = typeof body.adminId === 'string' ? body.adminId : '';
  const password = typeof body.password === 'string' ? body.password : '';

  const check = await verifyAdminCredentials(env, adminId, password);
  if (!check.ok || !check.adminId) {
    return jsonResponse({ error: check.error ?? 'Authentication failed.' }, check.status);
  }

  const { token, expiresAt } = await signAdminSessionToken(env, check.adminId);
  const cookie = buildAdminSessionCookie(token, request.url, false);

  return jsonResponse(
    {
      ok: true,
      token,
      adminId: check.adminId,
      expiresAt,
    },
    200,
    { 'Set-Cookie': cookie },
  );
};
