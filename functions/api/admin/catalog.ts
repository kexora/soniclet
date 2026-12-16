import type { CatalogThemeEntry, CompactCatalogSong } from '../../../src/types/catalog';
import { normalizeCatalogThemes } from '../../../src/songs';
import {
  githubDeleteFile,
  githubReadJsonFile,
  githubWriteJsonFile,
  isGithubSyncConfigured,
  isValidGithubRepo,
  jsonResponse,
  requireAuthenticatedAdmin,
} from '../../_lib/adminCore';
import {
  applyCatalogMutation,
  loadFullCatalogFromAdapter,
  type CatalogMutationAction,
  type CatalogStorageAdapter,
} from '../../_lib/catalogMutations';
import type { CloudflareEnv, PagesFunctionHandler } from '../../_lib/types';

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
        throw new Error(
          'GitHub repo sync is not configured. Set GITHUB_TOKEN and GITHUB_REPO in Cloudflare Pages Environment Variables to save directly to your repository.',
        );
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
        throw new Error(
          'GitHub repo sync is not configured. Set GITHUB_TOKEN and GITHUB_REPO in Cloudflare Pages Environment Variables to commit song updates.',
        );
      }
      await githubWriteJsonFile(env, `public/catalog/songs/${slug}.json`, songs, commitMessage);
    },

    deleteCategorySongs: async (slug, commitMessage) => {
      if (!githubReady) {
        throw new Error(
          'GitHub repo sync is not configured. Set GITHUB_TOKEN and GITHUB_REPO in Cloudflare Pages Environment Variables to delete category files.',
        );
      }
      await githubDeleteFile(env, `public/catalog/songs/${slug}.json`, commitMessage);
    },
  };
}

export const onRequestGet: PagesFunctionHandler = async ({ request, env }) => {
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

export const onRequestPost: PagesFunctionHandler = async ({ request, env }) => {
  const auth = await requireAuthenticatedAdmin(request, env);
  if (!auth.ok) return auth.response;

  let body: CatalogMutationAction;
  try {
    body = (await request.json()) as CatalogMutationAction;
  } catch {
    return jsonResponse({ error: 'Invalid JSON request payload.' }, 400);
  }

  if (!body || typeof body !== 'object' || !('action' in body)) {
    return jsonResponse({ error: 'Missing catalog mutation action.' }, 400);
  }

  if (!isGithubSyncConfigured(env)) {
    return jsonResponse(
      {
        error:
          'GitHub repository sync is not configured. Set GITHUB_TOKEN and GITHUB_REPO in Cloudflare Pages Environment Variables to persist changes.',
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
    return jsonResponse({ error: message }, 400);
  }
};
