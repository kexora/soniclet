import type { CloudflareEnv } from './types';

const encoder = new TextEncoder();
const decoder = new TextDecoder();

const SESSION_TTL_MS = 1000 * 60 * 60 * 24; // 24 hours
export const ADMIN_COOKIE_NAME = 'soniclet_admin_session';

function readGlobalProcessEnv(): Record<string, string | undefined> | undefined {
  const g = globalThis as unknown as {
    process?: { env?: Record<string, string | undefined> };
  };
  return g?.process?.env;
}

function pickTrimmedEnvValue(
  primary: unknown,
  fallback?: unknown,
): string | undefined {
  if (typeof primary === 'string' && primary.trim().length > 0) {
    return primary.trim();
  }
  if (typeof fallback === 'string' && fallback.trim().length > 0) {
    return fallback.trim();
  }
  return undefined;
}

export function resolveAdminEnv(env?: CloudflareEnv): CloudflareEnv {
  const procEnv = readGlobalProcessEnv();
  return {
    ADMIN_ID: pickTrimmedEnvValue(env?.ADMIN_ID, procEnv?.ADMIN_ID),
    ADMIN_PASSWORD: pickTrimmedEnvValue(env?.ADMIN_PASSWORD, procEnv?.ADMIN_PASSWORD),
    ADMIN_PASSWORD_HASH: pickTrimmedEnvValue(
      env?.ADMIN_PASSWORD_HASH,
      procEnv?.ADMIN_PASSWORD_HASH,
    ),
    ADMIN_SESSION_SECRET: pickTrimmedEnvValue(
      env?.ADMIN_SESSION_SECRET,
      procEnv?.ADMIN_SESSION_SECRET,
    ),
    GITHUB_TOKEN: pickTrimmedEnvValue(env?.GITHUB_TOKEN, procEnv?.GITHUB_TOKEN),
    GITHUB_REPO: pickTrimmedEnvValue(env?.GITHUB_REPO, procEnv?.GITHUB_REPO),
    GITHUB_BRANCH:
      pickTrimmedEnvValue(env?.GITHUB_BRANCH, procEnv?.GITHUB_BRANCH) ?? 'main',
    YOUTUBE_API_KEY: pickTrimmedEnvValue(env?.YOUTUBE_API_KEY, procEnv?.YOUTUBE_API_KEY),
    ASSETS: env?.ASSETS,
  };
}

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
  const resolved = resolveAdminEnv(env);
  const id = (resolved.ADMIN_ID ?? '').trim();
  const pw = (resolved.ADMIN_PASSWORD ?? '').trim();
  const hash = (resolved.ADMIN_PASSWORD_HASH ?? '').trim();
  return id.length > 0 && (pw.length > 0 || hash.length > 0);
}

export function isValidGithubRepo(repo?: string): boolean {
  return Boolean(repo && /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repo.trim()));
}

export function isGithubSyncConfigured(env?: CloudflareEnv): boolean {
  const resolved = resolveAdminEnv(env);
  return Boolean((resolved.GITHUB_TOKEN ?? '').trim()) && isValidGithubRepo(resolved.GITHUB_REPO);
}

export function getMissingAuthEnvVars(env?: CloudflareEnv): string[] {
  const resolved = resolveAdminEnv(env);
  const missing: string[] = [];
  if (!(resolved.ADMIN_ID ?? '').trim()) {
    missing.push('ADMIN_ID');
  }
  if (!(resolved.ADMIN_PASSWORD ?? '').trim() && !(resolved.ADMIN_PASSWORD_HASH ?? '').trim()) {
    missing.push('ADMIN_PASSWORD');
  }
  return missing;
}

export function getMissingGithubEnvVars(env?: CloudflareEnv): string[] {
  const resolved = resolveAdminEnv(env);
  const missing: string[] = [];
  if (!(resolved.GITHUB_TOKEN ?? '').trim()) {
    missing.push('GITHUB_TOKEN');
  }
  if (!isValidGithubRepo(resolved.GITHUB_REPO)) {
    missing.push('GITHUB_REPO');
  }
  return missing;
}

export function getMissingAdminEnvVars(env?: CloudflareEnv): string[] {
  const resolved = resolveAdminEnv(env);
  const missing = [...getMissingAuthEnvVars(resolved)];
  if (!(resolved.ADMIN_SESSION_SECRET ?? '').trim()) {
    missing.push('ADMIN_SESSION_SECRET');
  }
  missing.push(...getMissingGithubEnvVars(resolved));
  return missing;
}

export async function verifyAdminCredentials(
  env: CloudflareEnv,
  adminIdInput: string,
  passwordInput: string,
): Promise<{ ok: boolean; status: number; error?: string; missing?: string[]; adminId?: string }> {
  const resolved = resolveAdminEnv(env);
  if (!isAdminAuthConfigured(resolved)) {
    const missing = getMissingAdminEnvVars(resolved);
    return {
      ok: false,
      status: 503,
      missing,
      error: `Missing env vars: ${missing.join(', ')}`,
    };
  }

  const expectedId = (resolved.ADMIN_ID ?? '').trim();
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
  const expectedHash = (resolved.ADMIN_PASSWORD_HASH ?? '').trim().toLowerCase();
  if (expectedHash) {
    const normalizedExpected = expectedHash.replace(/^sha256:/, '');
    const actualHash = await sha256Hex(passwordInput);
    pwMatch = await timingSafeEqualStrings(actualHash, normalizedExpected);
  } else {
    const expectedPw = (resolved.ADMIN_PASSWORD ?? '').trim();
    pwMatch = await timingSafeEqualStrings(passwordInput.trim(), expectedPw);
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
  const resolved = resolveAdminEnv(env);
  const explicitSecret = (resolved.ADMIN_SESSION_SECRET ?? '').trim();
  const hasAuthCreds = isAdminAuthConfigured(resolved);
  if (!hasAuthCreds && explicitSecret.length < 16) return null;

  const material =
    explicitSecret.length >= 16
      ? explicitSecret
      : `soniclet-derived-session-v1:${resolved.ADMIN_ID ?? ''}:${resolved.ADMIN_PASSWORD_HASH || resolved.ADMIN_PASSWORD || ''}`;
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
  const resolved = resolveAdminEnv(env);
  const key = await getSessionHmacKey(resolved);
  if (!key) {
    const missing = getMissingAdminEnvVars(resolved);
    throw new Error(`Missing env vars: ${missing.join(', ')}`);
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
  const resolved = resolveAdminEnv(env);
  const key = await getSessionHmacKey(resolved);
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

export function extractTokensFromRequest(request: Request): string[] {
  const tokens: string[] = [];
  const authHeader = request.headers.get('Authorization') ?? '';
  if (/^Bearer\s+/i.test(authHeader)) {
    const bearer = authHeader.replace(/^Bearer\s+/i, '').trim();
    if (bearer) tokens.push(bearer);
  }
  const cookieHeader = request.headers.get('Cookie') ?? '';
  for (const part of cookieHeader.split(';')) {
    const [k, ...rest] = part.trim().split('=');
    if (k === ADMIN_COOKIE_NAME) {
      const cookieToken = decodeURIComponent(rest.join('=')).trim();
      if (cookieToken && !tokens.includes(cookieToken)) {
        tokens.push(cookieToken);
      }
    }
  }
  return tokens;
}

export function extractTokenFromRequest(request: Request): string | null {
  return extractTokensFromRequest(request)[0] ?? null;
}

export async function verifyAdminRequestTokens(
  request: Request,
  env: CloudflareEnv,
): Promise<{ valid: boolean; adminId?: string; expiresAt?: number }> {
  const candidates = extractTokensFromRequest(request);
  for (const token of candidates) {
    const check = await verifyAdminSessionToken(env, token);
    if (check.valid && check.adminId && check.expiresAt) {
      return check;
    }
  }
  return { valid: false };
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
    'SameSite=Lax',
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
  const resolved = resolveAdminEnv(env);
  if (!isAdminAuthConfigured(resolved)) {
    const missing = getMissingAdminEnvVars(resolved);
    return {
      ok: false,
      response: jsonResponse(
        {
          error: `Missing env vars: ${missing.join(', ')}`,
          missing,
        },
        503,
      ),
    };
  }
  const check = await verifyAdminRequestTokens(request, resolved);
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
    'User-Agent': 'Soniclet-Admin',
    'X-GitHub-Api-Version': '2022-11-28',
    'Cache-Control': 'no-store',
    Pragma: 'no-cache',
  };
}

function formatGithubErrorDetail(rawText: string): string {
  const trimmed = rawText.trim();
  if (!trimmed) return 'Unknown GitHub API error';
  try {
    const parsed = JSON.parse(trimmed) as { message?: string };
    if (parsed && typeof parsed.message === 'string' && parsed.message.trim()) {
      return parsed.message.trim();
    }
  } catch {
    // Non-JSON response
  }
  return trimmed.slice(0, 220);
}

export async function githubGetFileSha(
  env: CloudflareEnv,
  repoPath: string,
): Promise<string | null> {
  assertSafeCatalogRepoPath(repoPath);
  const resolved = resolveAdminEnv(env);
  const repo = (resolved.GITHUB_REPO ?? '').trim();
  const branch = (resolved.GITHUB_BRANCH ?? 'main').trim() || 'main';
  const token = (resolved.GITHUB_TOKEN ?? '').trim();
  if (!token || !isValidGithubRepo(repo)) {
    const missing = getMissingGithubEnvVars(resolved);
    throw new Error(`Missing env vars: ${missing.join(', ')}`);
  }

  const url = `https://api.github.com/repos/${repo}/contents/${repoPath}?ref=${encodeURIComponent(branch)}`;
  const res = await fetch(url, { headers: getGithubHeaders(token) });
  if (res.status === 404) {
    return null;
  }
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`GitHub metadata fetch failed (${res.status}): ${formatGithubErrorDetail(errText)}`);
  }
  const json = (await res.json()) as { sha?: string };
  return json.sha ?? null;
}

export async function githubReadJsonFile<T>(
  env: CloudflareEnv,
  repoPath: string,
): Promise<{ data: T | null; sha: string | null }> {
  assertSafeCatalogRepoPath(repoPath);
  const resolved = resolveAdminEnv(env);
  const repo = (resolved.GITHUB_REPO ?? '').trim();
  const branch = (resolved.GITHUB_BRANCH ?? 'main').trim() || 'main';
  const token = (resolved.GITHUB_TOKEN ?? '').trim();
  if (!token || !isValidGithubRepo(repo)) {
    const missing = getMissingGithubEnvVars(resolved);
    throw new Error(`Missing env vars: ${missing.join(', ')}`);
  }

  const url = `https://api.github.com/repos/${repo}/contents/${repoPath}?ref=${encodeURIComponent(branch)}`;
  const res = await fetch(url, { headers: getGithubHeaders(token) });
  if (res.status === 404) {
    return { data: null, sha: null };
  }
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`GitHub read failed (${res.status}): ${formatGithubErrorDetail(errText)}`);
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
  const resolved = resolveAdminEnv(env);
  const repo = (resolved.GITHUB_REPO ?? '').trim();
  const branch = (resolved.GITHUB_BRANCH ?? 'main').trim() || 'main';
  const token = (resolved.GITHUB_TOKEN ?? '').trim();
  if (!token || !isValidGithubRepo(repo)) {
    const missing = getMissingGithubEnvVars(resolved);
    throw new Error(`Missing env vars: ${missing.join(', ')}`);
  }

  const contentB64 = utf8ToBase64(`${JSON.stringify(data, null, 2)}\n`);
  const url = `https://api.github.com/repos/${repo}/contents/${repoPath}`;

  let sha =
    expectedSha !== undefined
      ? (expectedSha ?? undefined)
      : ((await githubGetFileSha(resolved, repoPath)) ?? undefined);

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
  for (let retry = 0; retry < 2 && res.status === 409; retry += 1) {
    // Re-fetch latest SHA from GitHub HEAD in case of direct GitHub or concurrent edits
    sha = (await githubGetFileSha(resolved, repoPath)) ?? undefined;
    res = await attemptPut(sha);
  }

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`GitHub commit failed (${res.status}): ${formatGithubErrorDetail(errText)}`);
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
  const resolved = resolveAdminEnv(env);
  const repo = (resolved.GITHUB_REPO ?? '').trim();
  const branch = (resolved.GITHUB_BRANCH ?? 'main').trim() || 'main';
  const token = (resolved.GITHUB_TOKEN ?? '').trim();
  if (!token || !isValidGithubRepo(repo)) {
    const missing = getMissingGithubEnvVars(resolved);
    throw new Error(`Missing env vars: ${missing.join(', ')}`);
  }

  let sha =
    expectedSha !== undefined
      ? (expectedSha ?? undefined)
      : ((await githubGetFileSha(resolved, repoPath)) ?? undefined);
  if (!sha) return; // File already absent on GitHub

  const url = `https://api.github.com/repos/${repo}/contents/${repoPath}`;
  const attemptDelete = async (useSha: string) =>
    fetch(url, {
      method: 'DELETE',
      headers: {
        ...getGithubHeaders(token),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        message: commitMessage,
        sha: useSha,
        branch,
      }),
    });

  let res = await attemptDelete(sha);
  for (let retry = 0; retry < 2 && res.status === 409; retry += 1) {
    const freshSha = await githubGetFileSha(resolved, repoPath);
    if (!freshSha) return; // Already deleted concurrently
    sha = freshSha;
    res = await attemptDelete(sha);
  }

  if (!res.ok && res.status !== 404) {
    const errText = await res.text().catch(() => '');
    throw new Error(`GitHub delete failed (${res.status}): ${formatGithubErrorDetail(errText)}`);
  }
}
