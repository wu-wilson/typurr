import { useCallback } from 'react';
import { flushSync } from 'react-dom';

import { useReducedMotion } from './useMotion';

import { holdBackPress } from '../lib/heldKeys';

import type { ScreenPoint } from '../lib/geometry';

const WIPE_MS = 400;

const WIPE_FRAMES = 10;

const STAIRS_PER_QUARTER = 40;

const REDUCED_FADE_MS = 150;

const changeStillApplied = (): void => undefined;

function diamond({ x, y }: ScreenPoint, radius: number): string {
  const step = radius / STAIRS_PER_QUARTER;
  const points: string[] = [];
  const quarters: [number, number, number, number][] = [
    [0, -1, 1, 1],
    [1, 0, -1, 1],
    [0, 1, -1, -1],
    [-1, 0, 1, -1],
  ];
  for (const [tipX, tipY, dx, dy] of quarters) {
    for (let index = 0; index < STAIRS_PER_QUARTER; index++) {
      const px = x + tipX * radius + dx * index * step;
      const py = y + tipY * radius + dy * index * step;
      points.push(tipY === 0 ? `${px}px ${py}px, ${px}px ${py + dy * step}px` : `${px}px ${py}px, ${px + dx * step}px ${py}px`);
    }
  }
  return `polygon(${points.join(', ')})`;
}

export function useLookWipe(): (change: () => void, origin?: ScreenPoint | null) => void {
  const reduced = useReducedMotion();

  return useCallback(
    (change, origin) => {
      if (!('startViewTransition' in document)) {
        change();
        return;
      }
      const transition = document.startViewTransition(() => flushSync(change));
      const holdPresses = (event: MouseEvent | KeyboardEvent): void => {
        if ('key' in event) {
          if (event.key === 'Escape') event.preventDefault();
          else holdBackPress(event);
          return;
        }
        const landsOnWipe = event.target === document.documentElement;
        if (landsOnWipe) event.preventDefault();
      };
      document.addEventListener('mousedown', holdPresses);
      document.addEventListener('keydown', holdPresses);
      const letGo = (): void => {
        document.removeEventListener('mousedown', holdPresses);
        document.removeEventListener('keydown', holdPresses);
      };
      transition.finished.then(letGo, letGo);
      transition.ready
        .then(() => {
          const defaultFades = document.getAnimations().filter((animation) => {
            const effect = animation.effect;
            return effect instanceof KeyframeEffect && effect.pseudoElement?.startsWith('::view-transition');
          });
          if (reduced) {
            for (const animation of defaultFades) animation.effect?.updateTiming({ duration: REDUCED_FADE_MS });
            return;
          }
          for (const animation of defaultFades) animation.cancel();
          const from = origin ?? { x: window.innerWidth / 2, y: window.innerHeight / 2 };
          const radius = Math.max(from.x, window.innerWidth - from.x) + Math.max(from.y, window.innerHeight - from.y);
          document.documentElement.animate(
            { clipPath: [diamond(from, 0), diamond(from, radius)] },
            { duration: WIPE_MS, easing: `steps(${WIPE_FRAMES}, end)`, pseudoElement: '::view-transition-new(root)' },
          );
        })
        .catch(changeStillApplied);
    },
    [reduced],
  );
}
