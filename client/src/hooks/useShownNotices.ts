import { useEffect } from 'react';
import { useLocation } from 'react-router';

import { usePlayer } from '../store/player';

import type { Notice } from '../types/notice';

/** How long (ms) after a line arrives it still follows a navigation, as when signing out lands back on the test. */
const CARRY_MS = 1500;

/** Where and when each line first showed, by notice id. */
const seen = new Map<number, { path: string; at: number }>();

/**
 * Says whether a key types a character, the kind that starts a test.
 * @param event - The key press
 * @returns True for a printable key with no Ctrl, Cmd or Alt, outside a composition
 */
function typesCharacter(event: KeyboardEvent): boolean {
  return event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey && !event.isComposing;
}

/**
 * The in-place lines to show on this page.
 * @returns The notices to show, oldest first, each until the player leaves the page it showed on, or above the words on
 *   Type until the first keystroke, so typing never waits for it
 */
export function useShownNotices(): Notice[] {
  const notices = usePlayer((state) => state.notices);
  const dismissNotice = usePlayer((state) => state.dismissNotice);
  const { pathname } = useLocation();

  useEffect(() => {
    const now = Date.now();
    const live = new Set(notices.map((notice) => notice.id));
    for (const id of seen.keys()) if (!live.has(id)) seen.delete(id);
    for (const notice of notices) {
      const entry = seen.get(notice.id);
      if (!entry) seen.set(notice.id, { path: pathname, at: now });
      else if (entry.path !== pathname && now - entry.at < CARRY_MS) seen.set(notice.id, { path: pathname, at: entry.at });
      else if (entry.path !== pathname) dismissNotice(notice.id);
    }
  }, [notices, pathname, dismissNotice]);

  useEffect(() => {
    if (pathname !== '/' || notices.length === 0) return;
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (typesCharacter(event)) for (const notice of notices) dismissNotice(notice.id);
    };
    // Captured, so it sees the key before the test's own input handles it.
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [pathname, notices, dismissNotice]);

  const now = Date.now();
  return notices.filter((notice) => {
    const entry = seen.get(notice.id);
    return !entry || entry.path === pathname || now - entry.at < CARRY_MS;
  });
}
