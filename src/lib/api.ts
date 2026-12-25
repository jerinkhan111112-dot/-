let authToken: string | null = null;
let unauthorizedHandler: ((msg: string) => void) | null = null;

export function setAuthToken(token: string | null) {
  authToken = token;
}

export function getAuthToken(): string | null {
  return authToken;
}

export function setUnauthorizedHandler(fn: ((msg: string) => void) | null) {
  unauthorizedHandler = fn;
}

export async function apiFetch<T = any>(
  url: string,
  options: RequestInit = {}
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }
  const res = await fetch(url, {
    credentials: 'same-origin',
    ...options,
    headers,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const isAuthRoute =
      url.startsWith('/api/auth/login') ||
      url.startsWith('/api/auth/signup') ||
      url.startsWith('/api/auth/verify-2fa') ||
      url.startsWith('/api/auth/google') ||
      url.startsWith('/api/auth/me') ||
      url.startsWith('/api/account/reveal-secret');
    if (res.status === 401 && !isAuthRoute && unauthorizedHandler) {
      unauthorizedHandler('Your session expired. Please sign in again.');
    }
    const err = new Error(data.error || data.toast || `Request failed (${res.status})`) as Error & {
      data?: any;
      status?: number;
    };
    err.data = data;
    err.status = res.status;
    throw err;
  }
  return data as T;
}

export function formatCountdown(ms: number): string {
  const safe = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(safe / 86400);
  const h = Math.floor((safe % 86400) / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  if (d > 0) return `${d}d ${String(h).padStart(2, '0')}h ${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s`;
  return `${String(h).padStart(2, '0')}h ${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s`;
}

export function formatTimeAgo(ts: number): string {
  const diff = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}
