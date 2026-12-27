import { useEffect, useRef } from 'react';
import { useMatch, useNavigate } from 'react-router';

import { useBack } from './useBack';

import { isInputMethodKey } from '../lib/focus';

const openStack: Array<{ close: () => void }> = [];

export function useEscape(onEscape: () => void, active = true): void {
  const handler = useRef(onEscape);

  useEffect(() => {
    handler.current = onEscape;
  });

  useEffect(() => {
    if (!active) return;
    const entry = { close: () => handler.current() };
    openStack.push(entry);
    return () => {
      openStack.splice(openStack.indexOf(entry), 1);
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
      const lastOpened = openStack.at(-1);
      if (lastOpened) lastOpened.close();
      else if (onSettings) back();
      else navigate('/settings');
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [routesShown, back, navigate, onSettings]);
}
