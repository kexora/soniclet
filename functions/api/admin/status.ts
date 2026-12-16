import {
  isAdminAuthConfigured,
  isGithubSyncConfigured,
  isValidGithubRepo,
  jsonResponse,
} from '../../_lib/adminCore';
import type { PagesFunctionHandler } from '../../_lib/types';

export const onRequestGet: PagesFunctionHandler = ({ env }) => {
  const repo = isValidGithubRepo(env.GITHUB_REPO) ? (env.GITHUB_REPO ?? '').trim() : null;
  const branch = (env.GITHUB_BRANCH ?? 'main').trim() || 'main';

  return jsonResponse({
    authConfigured: isAdminAuthConfigured(env),
    githubConfigured: isGithubSyncConfigured(env),
    youtubeApiConfigured: Boolean(env.YOUTUBE_API_KEY?.trim()),
    repo,
    branch,
    storageMode: isGithubSyncConfigured(env) ? 'github' : 'static-readonly',
  });
};
