import { useEffect, useRef } from 'react';

import { useCafeNav } from './useCafeNav';

import { appInert } from '../lib/focus';

const SWIPE_PX = { across: 50, stray: 40 };

const pansSideways = (element: HTMLElement): boolean => element.scrollWidth > element.clientWidth && ['auto', 'scroll'].includes(getComputedStyle(element).overflowX);

function keepsArrows(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable || ['TEXTAREA', 'SELECT'].includes(target.tagName)) return true;
  const isTextField = target instanceof HTMLInputElement && target.type !== 'checkbox';
  if (isTextField) return true;
  for (let node: HTMLElement | null = target; node; node = node.parentElement) {
    if (pansSideways(node)) return true;
  }
  return false;
}

interface UseCatNavResult {
  onPointerDown: (event: React.PointerEvent) => void;
  onPointerUp: (event: React.PointerEvent) => void;
}

export function useCatNav(id: string, order: string[], panel: boolean): UseCatNavResult {
  const { open } = useCafeNav();
  const start = useRef<{ x: number; y: number } | null>(null);
  const index = order.indexOf(id);
  const total = order.length;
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
      const modified = event.shiftKey || event.altKey || event.ctrlKey || event.metaKey;
      if (event.repeat || event.defaultPrevented || modified || keepsArrows(event.target)) return;
      if (appInert()) return;
      latest.current(event.key === 'ArrowLeft' ? -1 : 1);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [panel]);

  return {
    onPointerDown: (event: React.PointerEvent) => {
      const canSwipe = event.pointerType !== 'mouse' && event.isPrimary;
      start.current = canSwipe ? { x: event.clientX, y: event.clientY } : null;
    },
    onPointerUp: (event: React.PointerEvent) => {
      const from = start.current;
      start.current = null;
      if (!from) return;
      const across = event.clientX - from.x;
      if (Math.abs(across) < SWIPE_PX.across || Math.abs(event.clientY - from.y) > SWIPE_PX.stray) return;
      move(across > 0 ? -1 : 1);
    },
  };
}
