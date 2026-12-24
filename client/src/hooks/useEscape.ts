import { useEffect, useRef } from 'react';
import { useMatch, useNavigate } from 'react-router';

import { useBack } from './useBack';

import { isInputMethodKey } from '../lib/focus';

/** Whatever is open, most recent last. Esc closes the last one. */
const open: Array<{ close: () => void }> = [];

/**
 * Lets Esc close something while it's open, the most recently opened first.
 * @param onEscape - Closes it: a menu, a picker, a panel, a confirm or the reveal
 * @param active - Whether it's open now
 */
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

/**
 * Esc closes whatever is open first, or else opens Settings, or leaves them. Call once, from the app shell.
 * @param shown - Whether the routes show yet, since before they do Esc has nothing to open or leave
 */
export function useEscapeKey(shown: boolean): void {
  const navigate = useNavigate();
  // As the routes match it, so `/settings/` counts too.
  const onSettings = useMatch('/settings') !== null;
  const back = useBack();

  useEffect(() => {
    if (!shown) return;
    const handleKeyDown = (event: KeyboardEvent): void => {
      // A held Esc acts once, so it never flips between Settings and the page it came from. A control that uses Esc
      // itself, like a search field clearing its words, calls `preventDefault` and is left alone.
      if (event.key !== 'Escape' || event.repeat || event.defaultPrevented || isInputMethodKey(event)) return;
      const last = open.at(-1);
      if (last) last.close();
      else if (onSettings) back();
      else navigate('/settings');
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [shown, back, navigate, onSettings]);
}
