import type { PagesFunctionHandler } from '../../_lib/types';
import {
  getMissingAdminEnvVars,
  isAdminAuthConfigured,
  isGithubSyncConfigured,
  isValidGithubRepo,
  jsonResponse,
  resolveAdminEnv,
  verifyAdminRequestTokens,
} from './_auth';

export const onRequestGet: PagesFunctionHandler = async ({ request, env }) => {
  const runtimeEnv = resolveAdminEnv(env);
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

  const check = await verifyAdminRequestTokens(request, runtimeEnv);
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
