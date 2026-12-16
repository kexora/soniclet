import {
  extractTokenFromRequest,
  getMissingAdminEnvVars,
  isAdminAuthConfigured,
  isGithubSyncConfigured,
  isValidGithubRepo,
  jsonResponse,
  verifyAdminSessionToken,
} from '../../_lib/adminCore';
import type { PagesFunctionHandler } from '../../_lib/types';

export const onRequestGet: PagesFunctionHandler = async ({ request, env }) => {
  const runtimeEnv = env ?? {};
  const repo = isValidGithubRepo(runtimeEnv.GITHUB_REPO)
    ? (runtimeEnv.GITHUB_REPO ?? '').trim()
    : null;
  const branch = (runtimeEnv.GITHUB_BRANCH ?? 'main').trim() || 'main';
  const configured = isAdminAuthConfigured(runtimeEnv);
  const githubConfigured = isGithubSyncConfigured(runtimeEnv);
  const storageMode = githubConfigured ? 'github' : 'static-readonly';
  const missing = getMissingAdminEnvVars(runtimeEnv);

  if (!configured) {
    return jsonResponse({
      configured: false,
      authenticated: false,
      missing,
      adminId: '',
      expiresAt: 0,
      githubConfigured,
      repo,
      branch,
      storageMode,
    });
  }

  const token = extractTokenFromRequest(request);
  const check = await verifyAdminSessionToken(runtimeEnv, token);
  if (!check.valid || !check.adminId || !check.expiresAt) {
    return jsonResponse({
      configured: true,
      authenticated: false,
      missing,
      adminId: '',
      expiresAt: 0,
      githubConfigured,
      repo,
      branch,
      storageMode,
    });
  }

  return jsonResponse({
    configured: true,
    authenticated: true,
    missing,
    adminId: check.adminId,
    expiresAt: check.expiresAt,
    githubConfigured,
    repo,
    branch,
    storageMode,
  });
};
