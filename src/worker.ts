import type { CloudflareEnv, PagesEventContext, PagesFunctionHandler } from '../functions/_lib/types';
import { jsonResponse, resolveAdminEnv } from '../functions/api/admin/_auth';
import {
  onRequestDelete as adminCatalogDelete,
  onRequestGet as adminCatalogGet,
  onRequestPost as adminCatalogPost,
  onRequestPut as adminCatalogPut,
} from '../functions/api/admin/catalog';
import { onRequestPost as adminLoginPost } from '../functions/api/admin/login';
import { onRequestPost as adminLogoutPost } from '../functions/api/admin/logout';
import { onRequestGet as adminPlaylistGet } from '../functions/api/admin/playlist';
import { onRequestGet as adminSessionGet } from '../functions/api/admin/session';
import { onRequestGet as adminStatusGet } from '../functions/api/admin/status';
import {
  onRequestPost as adminSyncPost,
  onRequestPut as adminSyncPut,
} from '../functions/api/admin/sync';
import { onRequestGet as healthGet } from '../functions/api/health';
import { onRequestGet as playlistGet } from '../functions/api/playlist';
import { onRequestPost as oembedBatchPost } from '../functions/api/youtube/oembed-batch';

function normalizePathname(rawPath: string): string {
  if (rawPath.length > 1 && rawPath.endsWith('/')) {
    return rawPath.slice(0, -1);
  }
  return rawPath || '/';
}

function invokeHandler(
  handler: PagesFunctionHandler,
  request: Request,
  env: CloudflareEnv,
): Promise<Response> | Response {
  const ctx: PagesEventContext = {
    request,
    env,
    params: {},
    next: () => {
      if (env.ASSETS) {
        return env.ASSETS.fetch(request);
      }
      return Promise.resolve(new Response('Not Found', { status: 404 }));
    },
  };
  return handler(ctx);
}

function isStaticAssetLikePath(pathname: string): boolean {
  const lastSegment = pathname.split('/').pop() ?? '';
  return /\.[a-z0-9]{1,10}$/i.test(lastSegment);
}

function routeApiRequest(
  pathname: string,
  method: string,
  request: Request,
  env: CloudflareEnv,
): Promise<Response> | Response {
  if (method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        Allow: 'GET, POST, PUT, DELETE, OPTIONS',
        'Cache-Control': 'no-store',
      },
    });
  }

  switch (pathname) {
    case '/api/admin/status':
      if (method === 'GET') return invokeHandler(adminStatusGet, request, env);
      return jsonResponse({ error: 'Method Not Allowed' }, 405, { Allow: 'GET' });

    case '/api/admin/login':
      if (method === 'POST') return invokeHandler(adminLoginPost, request, env);
      return jsonResponse({ error: 'Method Not Allowed' }, 405, { Allow: 'POST' });

    case '/api/admin/logout':
      if (method === 'POST') return invokeHandler(adminLogoutPost, request, env);
      return jsonResponse({ error: 'Method Not Allowed' }, 405, { Allow: 'POST' });

    case '/api/admin/session':
      if (method === 'GET') return invokeHandler(adminSessionGet, request, env);
      return jsonResponse({ error: 'Method Not Allowed' }, 405, { Allow: 'GET' });

    case '/api/admin/catalog':
      if (method === 'GET') return invokeHandler(adminCatalogGet, request, env);
      if (method === 'POST') return invokeHandler(adminCatalogPost, request, env);
      if (method === 'PUT') return invokeHandler(adminCatalogPut, request, env);
      if (method === 'DELETE') return invokeHandler(adminCatalogDelete, request, env);
      return jsonResponse({ error: 'Method Not Allowed' }, 405, {
        Allow: 'GET, POST, PUT, DELETE',
      });

    case '/api/admin/sync':
      if (method === 'POST') return invokeHandler(adminSyncPost, request, env);
      if (method === 'PUT') return invokeHandler(adminSyncPut, request, env);
      return jsonResponse({ error: 'Method Not Allowed' }, 405, { Allow: 'POST, PUT' });

    case '/api/admin/playlist':
      if (method === 'GET') return invokeHandler(adminPlaylistGet, request, env);
      return jsonResponse({ error: 'Method Not Allowed' }, 405, { Allow: 'GET' });

    case '/api/health':
      if (method === 'GET') return invokeHandler(healthGet, request, env);
      return jsonResponse({ error: 'Method Not Allowed' }, 405, { Allow: 'GET' });

    case '/api/playlist':
      if (method === 'GET') return invokeHandler(playlistGet, request, env);
      return jsonResponse({ error: 'Method Not Allowed' }, 405, { Allow: 'GET' });

    case '/api/youtube/oembed-batch':
      if (method === 'POST') return invokeHandler(oembedBatchPost, request, env);
      return jsonResponse({ error: 'Method Not Allowed' }, 405, { Allow: 'POST' });

    default:
      return jsonResponse({ error: 'API route not found.' }, 404);
  }
}

interface WorkerExecutionContext {
  waitUntil?: (promise: Promise<unknown>) => void;
  passThroughOnException?: () => void;
}

export default {
  async fetch(
    request: Request,
    env: CloudflareEnv,
    _ctx?: WorkerExecutionContext,
  ): Promise<Response> {
    const runtimeEnv: CloudflareEnv = resolveAdminEnv(env);
    const url = new URL(request.url);
    const pathname = normalizePathname(url.pathname);
    const method = request.method.toUpperCase();

    if (pathname === '/api' || pathname.startsWith('/api/')) {
      const apiRes = await routeApiRequest(pathname, method, request, runtimeEnv);
      const headers = new Headers(apiRes.headers);
      headers.set('Cache-Control', 'no-store');
      return new Response(apiRes.body, {
        status: apiRes.status,
        statusText: apiRes.statusText,
        headers,
      });
    }

    if (!runtimeEnv.ASSETS) {
      return new Response('Static assets binding (ASSETS) is not configured.', { status: 500 });
    }

    if (pathname.startsWith('/catalog/')) {
      const assetRes = await runtimeEnv.ASSETS.fetch(request);
      if (assetRes.status === 404) {
        return jsonResponse({ error: 'Catalog file not found.' }, 404);
      }
      const headers = new Headers(assetRes.headers);
      headers.set('Cache-Control', 'no-store');
      return new Response(assetRes.body, {
        status: assetRes.status,
        statusText: assetRes.statusText,
        headers,
      });
    }

    const assetRes = await runtimeEnv.ASSETS.fetch(request);

    if (assetRes.status !== 404) {
      if (pathname === '/admin' || pathname.startsWith('/admin/')) {
        const headers = new Headers(assetRes.headers);
        headers.set('Cache-Control', 'no-store');
        return new Response(assetRes.body, {
          status: assetRes.status,
          statusText: assetRes.statusText,
          headers,
        });
      }
      return assetRes;
    }

    // SPA fallback for deep links / custom theme slugs created in Admin
    if ((method === 'GET' || method === 'HEAD') && !isStaticAssetLikePath(pathname)) {
      const spaRequest = new Request(new URL('/index.html', url.origin).toString(), {
        method,
        headers: request.headers,
      });
      const indexRes = await runtimeEnv.ASSETS.fetch(spaRequest);
      const headers = new Headers(indexRes.headers);
      if (pathname === '/admin' || pathname.startsWith('/admin/')) {
        headers.set('Cache-Control', 'no-store');
      }
      return new Response(indexRes.body, {
        status: indexRes.ok ? 200 : indexRes.status,
        statusText: indexRes.statusText,
        headers,
      });
    }

    return assetRes;
  },
};
