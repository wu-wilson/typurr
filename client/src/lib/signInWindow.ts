import { API_URL } from '../constants/config';

const START_URL = `${API_URL}/api/auth/google/start`;
const SIZE = { width: 500, height: 640 };

const ANSWER_GRACE_MS = 1500;
const NEVER_AWAY_LIMIT_MS = 3 * 60_000;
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

export function watchFocusDuringSignIn(waiting: () => boolean, giveUp: () => void): void {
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
    const unanswered = away ? now - backAt >= ANSWER_GRACE_MS : now - started >= NEVER_AWAY_LIMIT_MS;
    if (unanswered) {
      window.clearInterval(watcher);
      giveUp();
    }
  }, POLL_MS);
}
