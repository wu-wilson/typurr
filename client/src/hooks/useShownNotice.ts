import { useEffect } from 'react';
import { useLocation } from 'react-router';

import { usePlayer } from '../store/player';

import type { Notice } from '../types/notice';

let firstShown: { id: number; page: string } | null = null;

export function useShownNotice(held: boolean): Notice | null {
  const notice = usePlayer((state) => state.notice);
  const dismissNotice = usePlayer((state) => state.dismissNotice);
  const { pathname } = useLocation();

  useEffect(() => {
    if (!notice) return;
    if (firstShown?.id !== notice.id) {
      if (!held) firstShown = { id: notice.id, page: pathname };
    } else if (held || firstShown.page !== pathname) dismissNotice(notice.id);
  }, [held, notice, pathname, dismissNotice]);

  const leftItsPage = notice !== null && firstShown?.id === notice.id && firstShown.page !== pathname;
  return held || leftItsPage ? null : notice;
}
