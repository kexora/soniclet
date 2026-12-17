import type { PagesFunctionHandler } from '../../_lib/types';
import type { CatalogMutationAction } from '../../_lib/catalogMutations';
import { onRequestPost as catalogPost } from './catalog';
import { jsonResponse } from './_auth';

export const onRequestPost: PagesFunctionHandler = async (context) => {
  let rawText = '';
  try {
    rawText = await context.request.clone().text();
  } catch {
    rawText = '';
  }

  if (!rawText.trim()) {
    const payload: CatalogMutationAction = { action: 'sync-defaults' };
    const rewritten = new Request(context.request.url, {
      method: 'POST',
      headers: context.request.headers,
      body: JSON.stringify(payload),
    });
    return catalogPost({ ...context, request: rewritten });
  }

  try {
    JSON.parse(rawText);
  } catch {
    return jsonResponse({ error: 'Invalid JSON request payload.' }, 400);
  }

  return catalogPost(context);
};

export const onRequestPut: PagesFunctionHandler = onRequestPost;
