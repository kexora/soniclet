import type { CatalogThemeEntry, CompactCatalogSong } from '../../../src/types/catalog';
import { normalizeCatalogThemes } from '../../../src/songs';
import {
  applyCatalogMutation,
  loadFullCatalogFromAdapter,
  type CatalogMutationAction,
  type CatalogStorageAdapter,
} from '../../_lib/catalogMutations';
import type { CloudflareEnv, PagesFunctionHandler } from '../../_lib/types';
import {
  getMissingGithubEnvVars,
  githubDeleteFile,
  githubReadJsonFile,
  githubWriteJsonFile,
  isGithubSyncConfigured,
  isValidGithubRepo,
  jsonResponse,
  requireAuthenticatedAdmin,
  resolveAdminEnv,
} from './_auth';

async function fetchStaticCatalogAsset<T>(
  requestUrl: string,
  env: CloudflareEnv,
  publicPath: string,
): Promise<T | null> {
  try {
    const assetUrl = new URL(publicPath, requestUrl).toString();
    const res = env.ASSETS
      ? await env.ASSETS.fetch(new Request(assetUrl))
      : await fetch(assetUrl, { headers: { Accept: 'application/json' } });
    if (!res.ok) return null;
    const ct = res.headers.get('content-type') ?? '';
    if (!ct.includes('json')) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

function createPagesCatalogAdapter(requestUrl: string, env: CloudflareEnv): CatalogStorageAdapter {
  const githubReady = isGithubSyncConfigured(env);

  return {
    readThemes: async () => {
      if (githubReady) {
        const remote = await githubReadJsonFile<CatalogThemeEntry[]>(
          env,
          'public/catalog/themes.json',
        );
        if (remote.data !== null) {
          return normalizeCatalogThemes(remote.data);
        }
      }
      const fallback = await fetchStaticCatalogAsset<CatalogThemeEntry[]>(
        requestUrl,
        env,
        '/catalog/themes.json',
      );
      return normalizeCatalogThemes(fallback ?? []);
    },

    writeThemes: async (themes, commitMessage) => {
      if (!githubReady) {
        const missing = getMissingGithubEnvVars(env);
        throw new Error(`Missing env vars: ${missing.join(', ')}`);
      }
      await githubWriteJsonFile(env, 'public/catalog/themes.json', themes, commitMessage);
    },

    readCategorySongs: async (slug) => {
      const repoPath = `public/catalog/songs/${slug}.json`;
      if (githubReady) {
        const remote = await githubReadJsonFile<CompactCatalogSong[]>(env, repoPath);
        if (remote.data !== null) {
          return Array.isArray(remote.data) ? remote.data : [];
        }
      }
      const fallback = await fetchStaticCatalogAsset<CompactCatalogSong[]>(
        requestUrl,
        env,
        `/catalog/songs/${encodeURIComponent(slug)}.json`,
      );
      return Array.isArray(fallback) ? fallback : null;
    },

    writeCategorySongs: async (slug, songs, commitMessage) => {
      if (!githubReady) {
        const missing = getMissingGithubEnvVars(env);
        throw new Error(`Missing env vars: ${missing.join(', ')}`);
      }
      await githubWriteJsonFile(env, `public/catalog/songs/${slug}.json`, songs, commitMessage);
    },

    deleteCategorySongs: async (slug, commitMessage) => {
      if (!githubReady) {
        const missing = getMissingGithubEnvVars(env);
        throw new Error(`Missing env vars: ${missing.join(', ')}`);
      }
      await githubDeleteFile(env, `public/catalog/songs/${slug}.json`, commitMessage);
    },
  };
}

async function handleCatalogMutation(
  request: Request,
  rawEnv: CloudflareEnv,
  overrideBody?: CatalogMutationAction,
): Promise<Response> {
  const env = resolveAdminEnv(rawEnv);
  const auth = await requireAuthenticatedAdmin(request, env);
  if (!auth.ok) return auth.response;

  let body: CatalogMutationAction;
  if (overrideBody) {
    body = overrideBody;
  } else {
    try {
      body = (await request.json()) as CatalogMutationAction;
    } catch {
      return jsonResponse({ error: 'Invalid JSON request payload.' }, 400);
    }
  }

  if (!body || typeof body !== 'object' || !('action' in body)) {
    return jsonResponse({ error: 'Missing catalog mutation action.' }, 400);
  }

  if (!isGithubSyncConfigured(env)) {
    const missing = getMissingGithubEnvVars(env);
    return jsonResponse(
      {
        error: `Missing env vars: ${missing.join(', ')}`,
        missing,
      },
      503,
    );
  }

  try {
    const adapter = createPagesCatalogAdapter(request.url, env);
    const result = await applyCatalogMutation(adapter, body);
    const repo = isValidGithubRepo(env.GITHUB_REPO) ? (env.GITHUB_REPO ?? '').trim() : null;
    const branch = (env.GITHUB_BRANCH ?? 'main').trim() || 'main';
    return jsonResponse({
      ...result,
      githubConfigured: true,
      repo,
      branch,
      storageMode: 'github',
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Catalog mutation failed.';
    const status = message.startsWith('GitHub ') ? 502 : 400;
    return jsonResponse({ error: message }, status);
  }
}

export const onRequestGet: PagesFunctionHandler = async ({ request, env: rawEnv }) => {
  const env = resolveAdminEnv(rawEnv);
  const auth = await requireAuthenticatedAdmin(request, env);
  if (!auth.ok) return auth.response;

  try {
    const adapter = createPagesCatalogAdapter(request.url, env);
    const snapshot = await loadFullCatalogFromAdapter(adapter);
    const repo = isValidGithubRepo(env.GITHUB_REPO) ? (env.GITHUB_REPO ?? '').trim() : null;
    const branch = (env.GITHUB_BRANCH ?? 'main').trim() || 'main';

    return jsonResponse({
      ...snapshot,
      githubConfigured: isGithubSyncConfigured(env),
      repo,
      branch,
      storageMode: isGithubSyncConfigured(env) ? 'github' : 'static-readonly',
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to load catalog.';
    return jsonResponse({ error: message }, 500);
  }
};

export const onRequestPost: PagesFunctionHandler = async ({ request, env }) =>
  handleCatalogMutation(request, env);

export const onRequestPut: PagesFunctionHandler = async ({ request, env }) =>
  handleCatalogMutation(request, env);

export const onRequestDelete: PagesFunctionHandler = async ({ request, env }) => {
  const url = new URL(request.url);
  const themeId = url.searchParams.get('themeId')?.trim();
  const videoId = url.searchParams.get('videoId')?.trim();

  if (themeId && videoId) {
    return handleCatalogMutation(request, env, {
      action: 'delete-song',
      themeId,
      videoId,
    });
  }
  if (themeId) {
    return handleCatalogMutation(request, env, {
      action: 'delete-theme',
      themeId,
    });
  }

  return handleCatalogMutation(request, env);
};
