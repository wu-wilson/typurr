import { API_TIMEOUT_MS, API_URL } from '../constants/config';

const ACCOUNT_HEADER = 'Account-Sub';

export class ApiError extends Error {
  readonly status: number;
  readonly body: unknown;

  constructor(status: number, message: string, body: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.body = body;
  }
}

export type RequestOptions = { method?: 'GET'; body?: undefined } | { method: 'POST' | 'PUT' | 'DELETE'; body: object };

export async function api<T>(path: string, options: RequestOptions = {}, sub?: string | null): Promise<T> {
  const hasBody = options.body !== undefined;
  const response = await fetch(`${API_URL}${path}`, {
    method: options.method ?? 'GET',
    headers: hasBody ? { 'Content-Type': 'application/json' } : {},
    body: hasBody ? JSON.stringify({ ...options.body, sub }) : undefined,
    credentials: 'include',
    signal: AbortSignal.timeout(API_TIMEOUT_MS),
  });
  const answeredFor = response.headers.get(ACCOUNT_HEADER);
  if (sub && answeredFor && answeredFor !== sub) throw new ApiError(412, `Request to ${path} reached another account`, null);
  if (response.status === 204) return undefined as T;
  if (!response.ok) {
    const body: unknown = await response.json().catch(() => null);
    throw new ApiError(response.status, `Request to ${path} failed (${response.status})`, body);
  }
  return (await response.json()) as T;
}

export function isNetworkDrop(err: unknown): boolean {
  return err instanceof TypeError;
}

export function mayHaveLanded(err: unknown): boolean {
  return !(err instanceof ApiError && err.status < 500);
}

function isTimeout(err: unknown): boolean {
  return err instanceof DOMException && ['TimeoutError', 'AbortError'].includes(err.name);
}

export function toUserMessage(err: unknown, fallback: string): string {
  if (err instanceof ApiError && err.status === 429) return 'Too many requests. Give it a moment.';
  if (err instanceof ApiError && err.status === 503) return 'Typurr is busy right now. Try again shortly.';
  return isNetworkDrop(err) || isTimeout(err) ? "Couldn't reach Typurr. Check your connection." : fallback;
}
