import { useCallback } from 'react';
import { flushSync } from 'react-dom';

import { useReducedMotion } from './useMotion';

import { holdBackPress } from '../lib/heldKeys';

import type { ScreenPoint } from '../lib/geometry';

/** How long the wipe takes (ms), in whole steps. */
const WIPE_MS = 400;

/** The wipe's steps in time, so it grows in even jumps and never eases. */
const WIPE_FRAMES = 10;

/** Stairs on each quarter of the diamond, so its edge reads as pixel steps. */
const STAIRS = 40;

/** Reduced motion's short fade (ms). */
const FADE_MS = 150;

/**
 * A stepped diamond around a point, as a clip-path polygon with the same points at every size, so a wipe can grow it.
 * @param origin - Its middle, in pixels from the element's top left
 * @param radius - From the middle to each tip, in pixels
 * @returns The polygon
 */
function diamond({ x, y }: ScreenPoint, radius: number): string {
  const step = radius / STAIRS;
  const points: string[] = [];
  // Each quarter walks from one tip to the next in stairs that jut outward: across first from the top and the bottom, and
  // down or up first from the sides.
  const quarters: [number, number, number, number][] = [
    [0, -1, 1, 1],
    [1, 0, -1, 1],
    [0, 1, -1, -1],
    [-1, 0, 1, -1],
  ];
  for (const [tipX, tipY, dx, dy] of quarters) {
    for (let index = 0; index < STAIRS; index++) {
      const px = x + tipX * radius + dx * index * step;
      const py = y + tipY * radius + dy * index * step;
      points.push(tipY === 0 ? `${px}px ${py}px, ${px}px ${py + dy * step}px` : `${px}px ${py}px, ${px + dx * step}px ${py}px`);
    }
  }
  return `polygon(${points.join(', ')})`;
}

/**
 * Repaints the site in another look with a pixel wipe spreading in whole steps from a point, like the cat it's from.
 * @returns A function taking the change that sets the new look, and where the wipe starts (the middle by default).
 *   Reduced motion makes it a short fade, and browsers without view transitions repaint at once
 */
export function useLookWipe(): (change: () => void, origin?: ScreenPoint | null) => void {
  const reduced = useReducedMotion();

  return useCallback(
    (change, origin) => {
      if (!('startViewTransition' in document)) {
        change();
        return;
      }
      // A press does nothing until it lands, since the page is only a picture while it runs. A click falls on the root,
      // and is kept from taking focus there, as from the button a reveal has just given it to. Space and Enter would
      // still press that button, and Esc close the reveal, so they're held back too, or one meant to hurry a box would
      // choose before the cat is seen.
      const transition = document.startViewTransition(() => flushSync(change));
      const hold = (event: MouseEvent | KeyboardEvent): void => {
        if ('key' in event) {
          if (event.key === 'Escape') event.preventDefault();
          else holdBackPress(event);
        } else if (event.target === document.documentElement) event.preventDefault();
      };
      document.addEventListener('mousedown', hold);
      document.addEventListener('keydown', hold);
      const letGo = (): void => {
        document.removeEventListener('mousedown', hold);
        document.removeEventListener('keydown', hold);
      };
      transition.finished.then(letGo, letGo);
      transition.ready
        .then(() => {
          const builtIn = document.getAnimations().filter((animation) => {
            const effect = animation.effect;
            return effect instanceof KeyframeEffect && effect.pseudoElement?.startsWith('::view-transition');
          });
          if (reduced) {
            for (const animation of builtIn) animation.effect?.updateTiming({ duration: FADE_MS });
            return;
          }
          for (const animation of builtIn) animation.cancel();
          const from = origin ?? { x: window.innerWidth / 2, y: window.innerHeight / 2 };
          const radius = Math.max(from.x, window.innerWidth - from.x) + Math.max(from.y, window.innerHeight - from.y);
          document.documentElement.animate(
            { clipPath: [diamond(from, 0), diamond(from, radius)] },
            { duration: WIPE_MS, easing: `steps(${WIPE_FRAMES}, end)`, pseudoElement: '::view-transition-new(root)' },
          );
        })
        // A transition skipped by another one still applied its change, so there's nothing to recover.
        .catch(() => undefined);
    },
    [reduced],
  );
}
