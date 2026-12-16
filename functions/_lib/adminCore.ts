import type { CloudflareEnv } from './types';

const encoder = new TextEncoder();
const decoder = new TextDecoder();

const SESSION_TTL_MS = 1000 * 60 * 60 * 24; // 24 hours
export const ADMIN_COOKIE_NAME = 'soniclet_admin_session';

export function jsonResponse(
  body: unknown,
  status = 200,
  extraHeaders?: Record<string, string>,
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...extraHeaders,
    },
  });
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(input: string): Uint8Array {
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
  const pad = normalized.length % 4 === 0 ? '' : '='.repeat(4 - (normalized.length % 4));
  const binary = atob(normalized + pad);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function utf8ToBase64(text: string): string {
  const bytes = encoder.encode(text);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function base64ToUtf8(b64: string): string {
  const clean = b64.replace(/\s+/g, '');
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return decoder.decode(bytes);
}

export async function timingSafeEqualStrings(a: string, b: string): Promise<boolean> {
  const keyData = encoder.encode('soniclet-constant-time-compare-v1');
  const key = await crypto.subtle.importKey(
    'raw',
    keyData,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const [macA, macB] = await Promise.all([
    crypto.subtle.sign('HMAC', key, encoder.encode(a)),
    crypto.subtle.sign('HMAC', key, encoder.encode(b)),
  ]);
  const viewA = new Uint8Array(macA);
  const viewB = new Uint8Array(macB);
  let diff = viewA.length ^ viewB.length;
  for (let i = 0; i < viewA.length; i += 1) {
    diff |= viewA[i] ^ viewB[i];
  }
  return diff === 0;
}

async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(value));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function isAdminAuthConfigured(env?: CloudflareEnv): boolean {
  const id = (env?.ADMIN_ID ?? '').trim();
  const pw = (env?.ADMIN_PASSWORD ?? '').trim();
  const hash = (env?.ADMIN_PASSWORD_HASH ?? '').trim();
  return id.length > 0 && (pw.length > 0 || hash.length > 0);
}

export function isValidGithubRepo(repo?: string): boolean {
  return Boolean(repo && /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repo.trim()));
}

export function isGithubSyncConfigured(env?: CloudflareEnv): boolean {
  return Boolean((env?.GITHUB_TOKEN ?? '').trim()) && isValidGithubRepo(env?.GITHUB_REPO);
}

export function getMissingAdminEnvVars(env?: CloudflareEnv): string[] {
  const missing: string[] = [];
  if (!(env?.ADMIN_ID ?? '').trim()) {
    missing.push('ADMIN_ID');
  }
  if (!(env?.ADMIN_PASSWORD ?? '').trim() && !(env?.ADMIN_PASSWORD_HASH ?? '').trim()) {
    missing.push('ADMIN_PASSWORD');
  }
  if (!(env?.ADMIN_SESSION_SECRET ?? '').trim()) {
    missing.push('ADMIN_SESSION_SECRET');
  }
  if (!(env?.GITHUB_TOKEN ?? '').trim()) {
    missing.push('GITHUB_TOKEN');
  }
  if (!isValidGithubRepo(env?.GITHUB_REPO)) {
    missing.push('GITHUB_REPO');
  }
  return missing;
}

export async function verifyAdminCredentials(
  env: CloudflareEnv,
  adminIdInput: string,
  passwordInput: string,
): Promise<{ ok: boolean; status: number; error?: string; adminId?: string }> {
  if (!isAdminAuthConfigured(env)) {
    const missing = getMissingAdminEnvVars(env);
    return {
      ok: false,
      status: 503,
      error: `Admin login is not configured yet. Missing environment variables: ${missing.join(', ')}. Add them in Cloudflare Workers -> Settings -> Variables and Secrets.`,
    };
  }

  const expectedId = (env.ADMIN_ID ?? '').trim();
  const cleanId = adminIdInput.trim();
  if (!cleanId || !passwordInput) {
    return {
      ok: false,
      status: 400,
      error: 'Admin ID and Password are required.',
    };
  }

  const idMatch = await timingSafeEqualStrings(cleanId, expectedId);

  let pwMatch = false;
  const expectedHash = (env.ADMIN_PASSWORD_HASH ?? '').trim().toLowerCase();
  if (expectedHash) {
    const normalizedExpected = expectedHash.replace(/^sha256:/, '');
    const actualHash = await sha256Hex(passwordInput);
    pwMatch = await timingSafeEqualStrings(actualHash, normalizedExpected);
  } else {
    const expectedPw = env.ADMIN_PASSWORD ?? '';
    pwMatch = await timingSafeEqualStrings(passwordInput, expectedPw);
  }

  if (!idMatch || !pwMatch) {
    return {
      ok: false,
      status: 401,
      error: 'Invalid Admin ID or Password.',
    };
  }

  return { ok: true, status: 200, adminId: expectedId };
}

async function getSessionHmacKey(env: CloudflareEnv): Promise<CryptoKey | null> {
  if (!isAdminAuthConfigured(env)) return null;
  const explicitSecret = (env.ADMIN_SESSION_SECRET ?? '').trim();
  const material =
    explicitSecret.length >= 16
      ? explicitSecret
      : `soniclet-derived-session-v1:${env.ADMIN_ID}:${env.ADMIN_PASSWORD_HASH || env.ADMIN_PASSWORD}`;
  const rawHash = await crypto.subtle.digest('SHA-256', encoder.encode(material));
  return crypto.subtle.importKey(
    'raw',
    rawHash,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify'],
  );
}

export async function signAdminSessionToken(
  env: CloudflareEnv,
  adminId: string,
): Promise<{ token: string; expiresAt: number }> {
  const key = await getSessionHmacKey(env);
  if (!key) {
    throw new Error('Admin authentication secrets are not configured.');
  }
  const now = Date.now();
  const expiresAt = now + SESSION_TTL_MS;
  const payloadBytes = encoder.encode(JSON.stringify({ sub: adminId, iat: now, exp: expiresAt }));
  const payloadB64 = bytesToBase64Url(payloadBytes);
  const sigBuf = await crypto.subtle.sign('HMAC', key, encoder.encode(payloadB64));
  const sigB64 = bytesToBase64Url(new Uint8Array(sigBuf));
  return { token: `${payloadB64}.${sigB64}`, expiresAt };
}

export async function verifyAdminSessionToken(
  env: CloudflareEnv,
  token: string | null | undefined,
): Promise<{ valid: boolean; adminId?: string; expiresAt?: number }> {
  if (!token || !token.includes('.')) return { valid: false };
  const key = await getSessionHmacKey(env);
  if (!key) return { valid: false };

  const parts = token.split('.');
  if (parts.length !== 2) return { valid: false };
  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return { valid: false };

  try {
    const sigBytes = base64UrlToBytes(sigB64);
    const sigCopy = new Uint8Array(sigBytes.length);
    sigCopy.set(sigBytes);
    const verified = await crypto.subtle.verify('HMAC', key, sigCopy, encoder.encode(payloadB64));
    if (!verified) return { valid: false };

    const parsed = JSON.parse(decoder.decode(base64UrlToBytes(payloadB64))) as {
      sub?: string;
      exp?: number;
    };
    if (!parsed.sub || typeof parsed.exp !== 'number' || parsed.exp <= Date.now()) {
      return { valid: false };
    }
    return { valid: true, adminId: parsed.sub, expiresAt: parsed.exp };
  } catch {
    return { valid: false };
  }
}

export function extractTokenFromRequest(request: Request): string | null {
  const authHeader = request.headers.get('Authorization') ?? '';
  if (/^Bearer\s+/i.test(authHeader)) {
    const token = authHeader.replace(/^Bearer\s+/i, '').trim();
    if (token) return token;
  }
  const cookieHeader = request.headers.get('Cookie') ?? '';
  for (const part of cookieHeader.split(';')) {
    const [k, ...rest] = part.trim().split('=');
    if (k === ADMIN_COOKIE_NAME) {
      return decodeURIComponent(rest.join('='));
    }
  }
  return null;
}

export function buildAdminSessionCookie(
  token: string,
  requestUrl: string,
  clear = false,
): string {
  const isHttps = requestUrl.startsWith('https://');
  const maxAge = clear ? 0 : Math.floor(SESSION_TTL_MS / 1000);
  const parts = [
    `${ADMIN_COOKIE_NAME}=${clear ? '' : encodeURIComponent(token)}`,
    'Path=/api/admin',
    'HttpOnly',
    'SameSite=Strict',
    `Max-Age=${maxAge}`,
  ];
  if (isHttps) {
    parts.push('Secure');
  }
  return parts.join('; ');
}

export async function requireAuthenticatedAdmin(
  request: Request,
  env: CloudflareEnv,
): Promise<{ ok: true; adminId: string; expiresAt: number } | { ok: false; response: Response }> {
  if (!isAdminAuthConfigured(env)) {
    return {
      ok: false,
      response: jsonResponse(
        { error: 'Admin authentication is not configured on this server.' },
        503,
      ),
    };
  }
  const token = extractTokenFromRequest(request);
  const check = await verifyAdminSessionToken(env, token);
  if (!check.valid || !check.adminId || !check.expiresAt) {
    return {
      ok: false,
      response: jsonResponse({ error: 'Unauthorized. Please sign in again.' }, 401),
    };
  }
  return { ok: true, adminId: check.adminId, expiresAt: check.expiresAt };
}

function assertSafeCatalogRepoPath(repoPath: string): void {
  if (
    repoPath !== 'public/catalog/themes.json' &&
    !/^public\/catalog\/songs\/[a-z0-9-]+\.json$/.test(repoPath)
  ) {
    throw new Error(`Unsafe catalog path rejected: ${repoPath}`);
  }
}

function getGithubHeaders(token: string): Record<string, string> {
  return {
    Authorization: `Bearer ${token.trim()}`,
    Accept: 'application/vnd.github+json',
    'User-Agent': 'Soniclet-Admin-Sync/1.0',
    'X-GitHub-Api-Version': '2022-11-28',
  };
}

export async function githubReadJsonFile<T>(
  env: CloudflareEnv,
  repoPath: string,
): Promise<{ data: T | null; sha: string | null }> {
  assertSafeCatalogRepoPath(repoPath);
  const repo = (env.GITHUB_REPO ?? '').trim();
  const branch = (env.GITHUB_BRANCH ?? 'main').trim() || 'main';
  const token = (env.GITHUB_TOKEN ?? '').trim();
  if (!token || !isValidGithubRepo(repo)) {
    throw new Error('GitHub integration (GITHUB_TOKEN and GITHUB_REPO) is not configured.');
  }

  const url = `https://api.github.com/repos/${repo}/contents/${repoPath}?ref=${encodeURIComponent(branch)}`;
  const res = await fetch(url, { headers: getGithubHeaders(token) });
  if (res.status === 404) {
    return { data: null, sha: null };
  }
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`GitHub read failed (${res.status}): ${errText.slice(0, 180)}`);
  }

  const json = (await res.json()) as { content?: string; sha?: string };
  if (!json.content) {
    return { data: null, sha: json.sha ?? null };
  }
  const decodedText = base64ToUtf8(json.content);
  return {
    data: JSON.parse(decodedText) as T,
    sha: json.sha ?? null,
  };
}

export async function githubWriteJsonFile(
  env: CloudflareEnv,
  repoPath: string,
  data: unknown,
  commitMessage: string,
  expectedSha?: string | null,
): Promise<string | null> {
  assertSafeCatalogRepoPath(repoPath);
  const repo = (env.GITHUB_REPO ?? '').trim();
  const branch = (env.GITHUB_BRANCH ?? 'main').trim() || 'main';
  const token = (env.GITHUB_TOKEN ?? '').trim();
  if (!token || !isValidGithubRepo(repo)) {
    throw new Error('GitHub integration (GITHUB_TOKEN and GITHUB_REPO) is not configured.');
  }

  const contentB64 = utf8ToBase64(`${JSON.stringify(data, null, 2)}\n`);
  const url = `https://api.github.com/repos/${repo}/contents/${repoPath}`;

  let sha = expectedSha ?? undefined;
  if (sha === undefined) {
    const existing = await githubReadJsonFile(env, repoPath);
    sha = existing.sha ?? undefined;
  }

  const attemptPut = async (useSha?: string) =>
    fetch(url, {
      method: 'PUT',
      headers: {
        ...getGithubHeaders(token),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        message: commitMessage,
        content: contentB64,
        branch,
        ...(useSha ? { sha: useSha } : {}),
      }),
    });

  let res = await attemptPut(sha);
  if (res.status === 409) {
    // Re-fetch latest SHA once in case of concurrent update
    const fresh = await githubReadJsonFile(env, repoPath);
    res = await attemptPut(fresh.sha ?? undefined);
  }

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`GitHub commit failed (${res.status}): ${errText.slice(0, 220)}`);
  }

  const out = (await res.json()) as { content?: { sha?: string } };
  return out.content?.sha ?? null;
}

export async function githubDeleteFile(
  env: CloudflareEnv,
  repoPath: string,
  commitMessage: string,
  expectedSha?: string | null,
): Promise<void> {
  assertSafeCatalogRepoPath(repoPath);
  const repo = (env.GITHUB_REPO ?? '').trim();
  const branch = (env.GITHUB_BRANCH ?? 'main').trim() || 'main';
  const token = (env.GITHUB_TOKEN ?? '').trim();
  if (!token || !isValidGithubRepo(repo)) {
    throw new Error('GitHub integration (GITHUB_TOKEN and GITHUB_REPO) is not configured.');
  }

  let sha = expectedSha ?? undefined;
  if (!sha) {
    const existing = await githubReadJsonFile(env, repoPath);
    sha = existing.sha ?? undefined;
  }
  if (!sha) return; // File already absent

  const url = `https://api.github.com/repos/${repo}/contents/${repoPath}`;
  const res = await fetch(url, {
    method: 'DELETE',
    headers: {
      ...getGithubHeaders(token),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      message: commitMessage,
      sha,
      branch,
    }),
  });

  if (!res.ok && res.status !== 404) {
    const errText = await res.text().catch(() => '');
    throw new Error(`GitHub delete failed (${res.status}): ${errText.slice(0, 220)}`);
  }
}
