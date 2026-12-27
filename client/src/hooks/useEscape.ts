import { useEffect, useRef } from 'react';
import { useMatch, useNavigate } from 'react-router';

import { useBack } from './useBack';

import { isInputMethodKey } from '../lib/focus';

const open: Array<{ close: () => void }> = [];

export function useEscape(onEscape: () => void, active = true): void {
  const handler = useRef(onEscape);

  useEffect(() => {
    handler.current = onEscape;
  });

  useEffect(() => {
    if (!active) return;
    const entry = { close: () => handler.current() };
    open.push(entry);
    return () => {
      open.splice(open.indexOf(entry), 1);
    };
  }, [active]);
}

export function useEscapeKey(routesShown: boolean): void {
  const navigate = useNavigate();
  const onSettings = useMatch('/settings') !== null;
  const back = useBack();

  useEffect(() => {
    if (!routesShown) return;
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key !== 'Escape' || event.repeat || event.defaultPrevented || isInputMethodKey(event)) return;
      const last = open.at(-1);
      if (last) last.close();
      else if (onSettings) back();
      else navigate('/settings');
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [routesShown, back, navigate, onSettings]);
}
