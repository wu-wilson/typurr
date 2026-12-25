import { API_TIMEOUT_MS, API_URL } from '../constants/config';

/** A failed answer from the Typurr API, with its status and parsed body for the cases that carry numbers, like a 409. */
export class ApiError extends Error {
  readonly status: number;
  readonly body: unknown;

  /**
   * Makes the error for an answer that wasn't 2xx.
   * @param status - The answer's status
   * @param message - What failed, naming the path and the status but never the body
   * @param body - The answer's parsed JSON, or null when it wasn't JSON
   */
  constructor(status: number, message: string, body: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.body = body;
  }
}

/** How to send one request. */
export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  /** Sent as JSON. Every state changing request has one, since the server's origin check refuses one without. */
  body?: unknown;
}

/**
 * Calls the Typurr API with the session cookie, failing a request that outlasts `API_TIMEOUT_MS`.
 * @param path - An API path beginning with `/api`
 * @param options - The method and a JSON body
 * @returns The parsed JSON, or undefined for a 204. It rejects with an `ApiError` on any answer that isn't 2xx, a
 *   `TypeError` when the network fails, an `AbortError` on timeout and a `SyntaxError` for a body that isn't JSON
 */
export async function api<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const hasBody = options.body !== undefined;
  // A controller and timer rather than `AbortSignal.timeout`, which older Safari lacks.
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), API_TIMEOUT_MS);
  try {
    const response = await fetch(`${API_URL}${path}`, {
      method: options.method ?? 'GET',
      headers: hasBody ? { 'Content-Type': 'application/json' } : {},
      body: hasBody ? JSON.stringify(options.body) : undefined,
      credentials: 'include',
      signal: controller.signal,
    });
    if (response.status === 204) return undefined as T;
    if (!response.ok) {
      const body: unknown = await response.json().catch(() => null);
      throw new ApiError(response.status, `Request to ${path} failed (${response.status})`, body);
    }
    // The API contract fixes each endpoint's JSON shape, so the casts to it live here alone. A body cut short by the
    // timeout or a dropped connection rejects, so no caller reads half an answer.
    return (await response.json()) as T;
  } finally {
    window.clearTimeout(timer);
  }
}

/**
 * Whether a request never got an answer.
 * @param err - The value `api` rejected with
 * @returns True when offline, on a dropped connection or a timeout
 */
function isUnreachable(err: unknown): boolean {
  return err instanceof TypeError || (err instanceof DOMException && err.name === 'AbortError');
}

/**
 * Turns a failed request into a short line for the player, never a URL, status or stack.
 * @param err - The value `api` rejected with
 * @param fallback - The screen's own line for any other failure
 * @returns A line for the player
 */
export function toUserMessage(err: unknown, fallback: string): string {
  if (err instanceof ApiError && err.status === 429) return 'Too many requests. Give it a moment.';
  if (err instanceof ApiError && err.status === 503) return 'Typurr is busy right now. Try again shortly.';
  return isUnreachable(err) ? "Couldn't reach Typurr. Check your connection." : fallback;
}
