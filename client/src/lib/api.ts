export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) { super(message); this.status = status; }
}
export async function api<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const form = body instanceof FormData;
  const res = await fetch(`/api${path}`, {
    method, credentials: 'same-origin',
    headers: body && !form ? { 'content-type': 'application/json' } : undefined,
    body: form ? body : body ? JSON.stringify(body) : undefined,
  }).catch(() => { throw new ApiError(0, 'You appear to be offline.'); });
  const data = await res.json().catch(() => null);
  if (!res.ok || data === null && res.headers.get('content-type')?.includes('json') !== true) throw new ApiError(res.status, data?.error ?? 'The store is temporarily unavailable.');
  return data as T;
}
