import { API_URL } from '../constants/config';

/** Sign in's start on the API, which sends the window on to Google's page. */
const START_URL = `${API_URL}/api/auth/google/start`;

/** The window's size, close to Google's own sign in window. */
const SIZE = { width: 500, height: 640 };

/** How long the window's answer may still take once this page has focus back, before the sign in counts as unfinished. */
const FOCUS_GRACE_MS = 1500;

/** How long a window that never took focus may stay open before the sign in counts as unfinished. */
const WAIT_LIMIT_MS = 3 * 60_000;

const POLL_MS = 500;

let opened: Window | null = null;
let watcher: number | undefined;

/**
 * Opens sign in's window, blank until `sendSignInWindow`. It opens in the press itself, so no pop up blocker stops it.
 * @returns Whether it opened
 */
export function openSignInWindow(): boolean {
  const left = Math.round(window.screenX + (window.outerWidth - SIZE.width) / 2);
  const top = Math.round(window.screenY + (window.outerHeight - SIZE.height) / 2);
  const features = `popup,width=${SIZE.width},height=${SIZE.height},left=${left},top=${top}`;
  opened = window.open('about:blank', 'typurr-sign-in', features);
  return opened !== null;
}

/**
 * Sends sign in's window on to Google's page, by way of the API's start.
 * @param timeZone - The device's zone, which the account keeps
 * @returns Whether the window was still open to send
 */
export function sendSignInWindow(timeZone: string): boolean {
  if (!opened || opened.closed) return false;
  opened.location.href = `${START_URL}?tz=${encodeURIComponent(timeZone)}`;
  return true;
}

/** Closes sign in's window, as Cancel does. Once Google's page has cut it off from this one, this does nothing. */
export function closeSignInWindow(): void {
  opened?.close();
  opened = null;
}

/**
 * Gives up on a sign in once focus has been back here a moment with no answer, or hasn't left in a few minutes.
 * @param waiting - Whether the sign in still waits on its window
 * @param giveUp - Marks the sign in unfinished
 */
export function watchSignInWindow(waiting: () => boolean, giveUp: () => void): void {
  // Google's page cuts the window off from this one, so whether it closed can't be read, and focus coming back stands
  // in for it.
  window.clearInterval(watcher);
  const started = performance.now();
  let away = false;
  let backAt = 0;
  watcher = window.setInterval(() => {
    if (!waiting()) {
      window.clearInterval(watcher);
      return;
    }
    if (!document.hasFocus()) {
      // The player is on Google's page, for as long as a password or a second step takes, and the server says when that's
      // too long.
      away = true;
      backAt = 0;
      return;
    }
    const now = performance.now();
    if (away && backAt === 0) backAt = now;
    if (away ? now - backAt >= FOCUS_GRACE_MS : now - started >= WAIT_LIMIT_MS) {
      window.clearInterval(watcher);
      giveUp();
    }
  }, POLL_MS);
}
