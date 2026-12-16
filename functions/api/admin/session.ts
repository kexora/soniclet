import {
  extractTokenFromRequest,
  isAdminAuthConfigured,
  isGithubSyncConfigured,
  isValidGithubRepo,
  jsonResponse,
  verifyAdminSessionToken,
} from '../../_lib/adminCore';
import type { PagesFunctionHandler } from '../../_lib/types';

export const onRequestGet: PagesFunctionHandler = async ({ request, env }) => {
  const repo = isValidGithubRepo(env.GITHUB_REPO) ? (env.GITHUB_REPO ?? '').trim() : null;
  const branch = (env.GITHUB_BRANCH ?? 'main').trim() || 'main';
  const githubConfigured = isGithubSyncConfigured(env);
  const storageMode = githubConfigured ? 'github' : 'static-readonly';

  if (!isAdminAuthConfigured(env)) {
    return jsonResponse({
      authenticated: false,
      adminId: '',
      expiresAt: 0,
      githubConfigured,
      repo,
      branch,
      storageMode,
    });
  }

  const token = extractTokenFromRequest(request);
  const check = await verifyAdminSessionToken(env, token);
  if (!check.valid || !check.adminId || !check.expiresAt) {
    return jsonResponse({
      authenticated: false,
      adminId: '',
      expiresAt: 0,
      githubConfigured,
      repo,
      branch,
      storageMode,
    });
  }

  return jsonResponse({
    authenticated: true,
    adminId: check.adminId,
    expiresAt: check.expiresAt,
    githubConfigured,
    repo,
    branch,
    storageMode,
  });
};
