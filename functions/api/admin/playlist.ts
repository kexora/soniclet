import type { PagesFunctionHandler } from '../../_lib/types';
import { onRequestGet as publicPlaylistGet } from '../playlist';
import { requireAuthenticatedAdmin, resolveAdminEnv } from './_auth';

export const onRequestGet: PagesFunctionHandler = async (context) => {
  const env = resolveAdminEnv(context.env);
  const auth = await requireAuthenticatedAdmin(context.request, env);
  if (!auth.ok) return auth.response;
  return publicPlaylistGet({ ...context, env });
};
