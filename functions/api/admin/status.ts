import type { PagesFunctionHandler } from '../../_lib/types';
import {
  getMissingAdminEnvVars,
  isAdminAuthConfigured,
  isGithubSyncConfigured,
  isValidGithubRepo,
  jsonResponse,
  resolveAdminEnv,
} from './_auth';

export const onRequestGet: PagesFunctionHandler = ({ env }) => {
  const runtimeEnv = resolveAdminEnv(env);
  const repo = isValidGithubRepo(runtimeEnv.GITHUB_REPO)
    ? (runtimeEnv.GITHUB_REPO ?? '').trim()
    : null;
  const branch = (runtimeEnv.GITHUB_BRANCH ?? 'main').trim() || 'main';

  return jsonResponse({
    authConfigured: isAdminAuthConfigured(runtimeEnv),
    githubConfigured: isGithubSyncConfigured(runtimeEnv),
    youtubeApiConfigured: Boolean(runtimeEnv.YOUTUBE_API_KEY?.trim()),
    missing: getMissingAdminEnvVars(runtimeEnv),
    repo,
    branch,
    storageMode: isGithubSyncConfigured(runtimeEnv) ? 'github' : 'static-readonly',
  });
};
