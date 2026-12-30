import { useEffect, useEffectEvent } from 'react';
import { useMatch, useNavigate } from 'react-router';

import { useBack } from './useBack';

import { isInputMethodKey } from '../lib/focus';

const open: Array<() => void> = [];

export function useEscape(onEscape: () => void, active = true): void {
  const close = useEffectEvent(onEscape);

  useEffect(() => {
    if (!active) return;
    open.push(close);
    return () => {
      open.splice(open.indexOf(close), 1);
    };
  }, [active]);
}

export function useEscapeKey(routesShown: boolean): void {
  const navigate = useNavigate();
  const onSettings = useMatch('/settings') !== null;
  const back = useBack();

  const handleKeyDown = useEffectEvent((event: KeyboardEvent): void => {
    if (event.key !== 'Escape' || event.repeat || event.defaultPrevented || isInputMethodKey(event)) return;
    const closeLast = open.at(-1);
    if (closeLast) closeLast();
    else if (onSettings) back();
    else navigate('/settings');
  });

  useEffect(() => {
    if (!routesShown) return;
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [routesShown]);
}
