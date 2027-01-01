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

type ChangeOptions = { method: 'POST' | 'PUT' | 'DELETE'; body: object };

export type RequestOptions = { method?: 'GET'; body?: undefined } | ChangeOptions;

export type Whose = { sub: string } | 'guest' | 'anyone';

function send(path: string, init?: RequestInit): Promise<Response> {
  return fetch(`${API_URL}${path}`, { credentials: 'include', signal: AbortSignal.timeout(API_TIMEOUT_MS), ...init });
}

function change(path: string, { method, body }: ChangeOptions, whose: Whose): Promise<Response> {
  const sub = typeof whose === 'object' ? whose.sub : undefined;
  return send(path, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...body, sub }) });
}

async function read(path: string, whose: Whose): Promise<Response> {
  const response = await send(path);
  if (whose === 'anyone') return response;
  const answeredFor = response.headers.get(ACCOUNT_HEADER);
  if (whose === 'guest') return answeredFor === null ? response : send(path, { credentials: 'omit' });
  if (answeredFor === whose.sub) return response;
  if (answeredFor !== null) throw new ApiError(412, `Request to ${path} reached another account`, null);
  if (response.ok) throw new ApiError(401, `Request to ${path} found no session`, null);
  return response;
}

export async function api<T>(path: string, options: RequestOptions = {}, whose: Whose = 'anyone'): Promise<T> {
  const response = await (options.body ? change(path, options, whose) : read(path, whose));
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
