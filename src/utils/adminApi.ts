import type { CatalogMutationAction, CatalogMutationResult } from '../../functions/_lib/catalogMutations';
import type { CatalogSongEntry, CatalogThemeEntry } from '../types/catalog';

const API_BASE = ((import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '').replace(
  /\/+$/,
  '',
);
const TOKEN_STORAGE_KEY = 'soniclet_admin_token_v1';

export type AdminStorageMode = 'github' | 'local-and-github' | 'local-disk' | 'static-readonly';

export interface AdminStatusResponse {
  authConfigured: boolean;
  githubConfigured: boolean;
  youtubeApiConfigured: boolean;
  missing?: string[];
  repo: string | null;
  branch: string;
  storageMode: AdminStorageMode;
}

export interface AdminSessionResponse {
  configured?: boolean;
  authenticated: boolean;
  missing?: string[];
  adminId: string;
  expiresAt: number;
  githubConfigured: boolean;
  repo: string | null;
  branch: string;
  storageMode: AdminStorageMode;
}

export interface AdminCatalogResponse {
  themes: CatalogThemeEntry[];
  songs: CatalogSongEntry[];
  githubConfigured: boolean;
  repo: string | null;
  branch: string;
  storageMode: AdminStorageMode;
}

export class AdminApiError extends Error {
  status: number;
  missing?: string[];
  constructor(message: string, status: number, missing?: string[]) {
    super(message);
    this.name = 'AdminApiError';
    this.status = status;
    this.missing = missing;
  }
}

export function getStoredAdminToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.sessionStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredAdminToken(token: string | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (token) {
      window.sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      window.sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota errors
  }
}

async function parseJsonOrThrow<T>(res: Response): Promise<T> {
  const ct = res.headers.get('content-type') ?? '';
  if (!ct.includes('json')) {
    throw new AdminApiError(
      'Admin API endpoint is unavailable here. Deploy on Cloudflare Workers or run the Soniclet backend server.',
      res.status || 503,
    );
  }
  const data = (await res.json()) as T & { error?: string; missing?: unknown };
  if (!res.ok) {
    const missingList = Array.isArray(data?.missing)
      ? data.missing.filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
      : undefined;
    const baseMessage = data?.error || `Request failed (${res.status})`;
    const fullMessage =
      missingList && missingList.length > 0 && !baseMessage.includes(missingList[0])
        ? `${baseMessage} (Missing: ${missingList.join(', ')})`
        : baseMessage;
    throw new AdminApiError(fullMessage, res.status, missingList);
  }
  return data;
}

function authHeaders(token?: string | null): Record<string, string> {
  const activeToken = token ?? getStoredAdminToken();
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (activeToken) {
    headers.Authorization = `Bearer ${activeToken}`;
  }
  return headers;
}

export async function getAdminStatus(): Promise<AdminStatusResponse> {
  const res = await fetch(`${API_BASE}/api/admin/status`, {
    headers: { Accept: 'application/json' },
    credentials: 'include',
    cache: 'no-store',
  });
  return parseJsonOrThrow<AdminStatusResponse>(res);
}

export async function loginAdmin(
  adminId: string,
  password: string,
): Promise<{ ok: true; token: string; adminId: string; expiresAt: number }> {
  const res = await fetch(`${API_BASE}/api/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ adminId, password }),
  });
  const payload = await parseJsonOrThrow<{
    ok: true;
    token: string;
    adminId: string;
    expiresAt: number;
  }>(res);
  setStoredAdminToken(payload.token);
  return payload;
}

export async function logoutAdmin(): Promise<void> {
  setStoredAdminToken(null);
  try {
    await fetch(`${API_BASE}/api/admin/logout`, {
      method: 'POST',
      credentials: 'include',
    });
  } catch {
    // Ignore network errors on sign-out
  }
}

export async function verifyAdminSession(): Promise<AdminSessionResponse> {
  const res = await fetch(`${API_BASE}/api/admin/session`, {
    headers: authHeaders(),
    credentials: 'include',
    cache: 'no-store',
  });
  return parseJsonOrThrow<AdminSessionResponse>(res);
}

export async function fetchAdminCatalog(): Promise<AdminCatalogResponse> {
  const res = await fetch(`${API_BASE}/api/admin/catalog`, {
    headers: authHeaders(),
    credentials: 'include',
    cache: 'no-store',
  });
  return parseJsonOrThrow<AdminCatalogResponse>(res);
}

export async function mutateAdminCatalog(
  payload: CatalogMutationAction,
): Promise<CatalogMutationResult & Omit<AdminCatalogResponse, 'themes' | 'songs'>> {
  const res = await fetch(`${API_BASE}/api/admin/catalog`, {
    method: 'POST',
    headers: {
      ...authHeaders(),
      'Content-Type': 'application/json',
    },
    credentials: 'include',
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow<
    CatalogMutationResult & Omit<AdminCatalogResponse, 'themes' | 'songs'>
  >(res);
}

export function formatAdminError(err: unknown, fallback = 'Action failed.'): string {
  if (err instanceof AdminApiError) {
    return err.message;
  }
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}
