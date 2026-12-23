import { useEffect, useRef } from 'react';

import { useCafeNav } from './useCafeNav';

import { appInert } from '../lib/focus';

/** How far (px) a sideways swipe has to travel, and how little it may stray up or down, to change cat. */
const SWIPE = { across: 50, stray: 40 };

/**
 * Whether focus keeps the arrow keys: a field moving its caret, or what pans sideways, like a cat in a wide room.
 * @param target - The key's target
 * @returns True when the arrow keys are its own
 */
function keepsArrows(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable || ['TEXTAREA', 'SELECT'].includes(target.tagName)) return true;
  // A checkbox, like Out in the cafe, has no use for them.
  if (target instanceof HTMLInputElement && target.type !== 'checkbox') return true;
  for (let node: HTMLElement | null = target; node; node = node.parentElement) {
    if (node.scrollWidth > node.clientWidth && ['auto', 'scroll'].includes(getComputedStyle(node).overflowX)) return true;
  }
  return false;
}

/** Result of {@link useCatNav}: pointer handlers for swiping between cats on a touch screen. */
interface UseCatNavResult {
  onPointerDown: (event: React.PointerEvent) => void;
  onPointerUp: (event: React.PointerEvent) => void;
}

/**
 * Previous and next through the cats you've unlocked, in the cafe grid's order, wrapping around at the ends.
 * @param id - The cat showing
 * @param order - Every met cat in the grid's order
 * @param panel - Whether it's desktop's panel, with the cafe under it and the arrow keys moving between cats, rather than
 *   a phone's page, which swipes
 * @returns The swipe's pointer handlers
 */
export function useCatNav(id: string, order: string[], panel: boolean): UseCatNavResult {
  const { open } = useCafeNav();
  const start = useRef<{ x: number; y: number } | null>(null);
  const index = order.indexOf(id);
  const total = order.length;
  // An only cat has nowhere to move on to. On a phone the cafe isn't under the page, so moving between cats leaves its
  // place alone.
  const move = (by: 1 | -1): void => {
    if (total > 1) open(order[(index + by + total) % total], { fromCafe: panel, replace: true });
  };

  const latest = useRef(move);
  useEffect(() => {
    latest.current = move;
  });

  useEffect(() => {
    if (!panel) return;
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      // A held arrow moves once, since every cat it passed would load its figures, and an hour's reads are limited.
      // With Shift it grows a selection, and with the rest it's the browser's or the system's own.
      if (event.repeat || event.defaultPrevented || event.shiftKey || event.altKey || event.ctrlKey || event.metaKey || keepsArrows(event.target)) return;
      // A reveal open over the panel, like a gift's, holds the app inert, and the panel under it stays put.
      if (appInert()) return;
      latest.current(event.key === 'ArrowLeft' ? -1 : 1);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [panel]);

  return {
    onPointerDown: (event: React.PointerEvent) => {
      // A second finger, as in a pinch, ends the swipe the first began.
      start.current = event.pointerType === 'mouse' || !event.isPrimary ? null : { x: event.clientX, y: event.clientY };
    },
    onPointerUp: (event: React.PointerEvent) => {
      const from = start.current;
      start.current = null;
      if (!from) return;
      const across = event.clientX - from.x;
      if (Math.abs(across) < SWIPE.across || Math.abs(event.clientY - from.y) > SWIPE.stray) return;
      move(across > 0 ? -1 : 1);
    },
  };
}
