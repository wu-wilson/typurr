import { API_URL } from '../constants/config';

const START_URL = `${API_URL}/api/auth/google/start`;

const SIZE = { width: 500, height: 640 };

const FOCUS_GRACE_MS = 1500;

const WAIT_LIMIT_MS = 3 * 60_000;

const POLL_MS = 500;

let opened: Window | null = null;
let watcher: number | undefined;

export function openSignInWindow(): boolean {
  const left = Math.round(window.screenX + (window.outerWidth - SIZE.width) / 2);
  const top = Math.round(window.screenY + (window.outerHeight - SIZE.height) / 2);
  const features = `popup,width=${SIZE.width},height=${SIZE.height},left=${left},top=${top}`;
  opened = window.open('about:blank', 'typurr-sign-in', features);
  return opened !== null;
}

export function sendSignInWindow(timeZone: string): boolean {
  if (!opened || opened.closed) return false;
  opened.location.href = `${START_URL}?tz=${encodeURIComponent(timeZone)}`;
  return true;
}

export function closeSignInWindow(): void {
  opened?.close();
  opened = null;
}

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
