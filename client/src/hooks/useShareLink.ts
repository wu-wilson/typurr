import { useEffect, useRef, useState } from 'react';

import { useBreakpoint } from './useBreakpoint';

const COPIED_MS = 2000;

const NOT_ERRORS = ['AbortError', 'InvalidStateError'];

interface UseShareLinkResult {
  label: string;
  state: 'idle' | 'copied' | 'failed';
  share: (link: string) => void;
}

export function useShareLink(): UseShareLinkResult {
  const phone = useBreakpoint() === 'phone';
  const [state, setState] = useState<UseShareLinkResult['state']>('idle');
  const timer = useRef(0);
  const hasShareMenu = phone && 'share' in navigator;

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = async (link: string): Promise<void> => {
    try {
      await navigator.clipboard.writeText(link);
      setState('copied');
      timer.current = window.setTimeout(() => setState('idle'), COPIED_MS);
    } catch {
      setState('failed');
    }
  };

  const openShareMenu = async (link: string): Promise<void> => {
    try {
      await navigator.share({ url: link });
    } catch (err) {
      const closedOrStillOpen = err instanceof DOMException && NOT_ERRORS.includes(err.name);
      if (!closedOrStillOpen) await copy(link);
    }
  };

  const share = (link: string): void => {
    window.clearTimeout(timer.current);
    setState('idle');
    void (hasShareMenu ? openShareMenu(link) : copy(link));
  };

  let label = hasShareMenu ? 'Share link' : 'Copy link';
  if (state === 'copied') label = 'Copied';

  return { label, state, share };
}
