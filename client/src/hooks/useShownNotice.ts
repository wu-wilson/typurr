import { useEffect } from 'react';
import { useLocation } from 'react-router';

import { usePlayer } from '../store/player';

import type { Notice } from '../types/notice';

/** The last line to show, by its id, and the page it first showed on. */
let seen: { id: number; page: string } | null = null;

/**
 * The in-place line to show on this page.
 * @param held - Whether the page shows none for now, as while a test runs, so none moves the words
 * @returns The notice to show, until the player leaves the page it showed on or that page holds its lines, or null for
 *   none. One that comes while they're held waits until they aren't, or for the next page
 */
export function useShownNotice(held: boolean): Notice | null {
  const notice = usePlayer((state) => state.notice);
  const dismissNotice = usePlayer((state) => state.dismissNotice);
  const { pathname } = useLocation();

  useEffect(() => {
    if (!notice) return;
    if (seen?.id !== notice.id) {
      if (!held) seen = { id: notice.id, page: pathname };
    } else if (held || seen.page !== pathname) dismissNotice(notice.id);
  }, [held, notice, pathname, dismissNotice]);

  const left = notice !== null && seen?.id === notice.id && seen.page !== pathname;
  return held || left ? null : notice;
}
