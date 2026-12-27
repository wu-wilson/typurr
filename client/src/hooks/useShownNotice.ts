import { useEffect } from 'react';
import { useLocation } from 'react-router';

import { usePlayer } from '../store/player';

import type { Notice } from '../types/notice';

let seen: { id: number; page: string } | null = null;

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
