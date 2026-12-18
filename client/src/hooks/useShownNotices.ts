import { useEffect } from 'react';
import { useLocation } from 'react-router';

import { usePlayer } from '../store/player';

import { keepsKeys } from '../lib/focus';

import type { Notice } from '../types/notice';

/** How long (ms) after a line arrives it still follows a navigation, as when signing out lands back on the test. */
const CARRY_MS = 1500;

/** Where and when each line first showed, by notice id. */
const seen = new Map<number, { path: string; at: number }>();

/**
 * Says whether a key types a character, the kind that starts a test.
 * @param event - The key press
 * @returns True for a printable key with no Ctrl, Cmd or Alt, outside a composition, in a text field or on the page,
 *   and false where another control or an overlay keeps it, like Space on a line's own Sign in or on a box's reveal
 */
function typesCharacter(event: KeyboardEvent): boolean {
  const { target } = event;
  const inText = target instanceof HTMLInputElement && target.type === 'text';
  return (inText || !keepsKeys(target)) && event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey && !event.isComposing;
}

/**
 * The in-place lines to show on this page.
 * @returns The notices to show, oldest first, each until the player leaves the page it showed on, or above the words on
 *   Type until the first character typed, so typing never waits for it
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
    const dismissAll = (): void => {
      for (const notice of notices) dismissNotice(notice.id);
    };
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (typesCharacter(event)) dismissAll();
    };
    // A phone's keyboard may send no key the page can read, so text going into the words counts too.
    const handleInput = (event: InputEvent): void => {
      if (event.inputType.startsWith('insert')) dismissAll();
    };
    // Captured, so they see the typing before the test's own input handles it.
    window.addEventListener('keydown', handleKeyDown, true);
    window.addEventListener('beforeinput', handleInput, true);
    return () => {
      window.removeEventListener('keydown', handleKeyDown, true);
      window.removeEventListener('beforeinput', handleInput, true);
    };
  }, [pathname, notices, dismissNotice]);

  const now = Date.now();
  return notices.filter((notice) => {
    const entry = seen.get(notice.id);
    return !entry || entry.path === pathname || now - entry.at < CARRY_MS;
  });
}
