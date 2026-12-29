import { useEffect, useRef } from 'react';

import { useReducedMotion } from './useMotion';

import type { RefObject } from 'react';

const SLOP = 6;

const CLOSE_SHARE = 1 / 3;

const FLICK_SPEED = 0.5;

const FLICK_WINDOW_MS = 100;

const STRETCH = 40;

const SETTLE_MS = 200;

const SETTLE_EASING = 'cubic-bezier(0.32, 0.72, 0, 1)';

interface Press {
  pointer: number;
  downY: number;
  from: number;
  onScrollableList: boolean;
  dragging: boolean;
  height: number;
  offset: number;
  trail: Array<{ y: number; time: number }>;
}

const drags = (press: Press, moved: number): boolean => press.dragging || (Math.abs(moved) >= SLOP && !(press.onScrollableList && moved < 0));

interface UseSheetDragResult {
  sheetRef: RefObject<HTMLDivElement | null>;
  scrimRef: RefObject<HTMLDivElement | null>;
  listRef: RefObject<HTMLDivElement | null>;
}

export function useSheetDrag(open: boolean, onClose: () => void): UseSheetDragResult {
  const sheetRef = useRef<HTMLDivElement>(null);
  const scrimRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const latest = useRef({ onClose, reduced });

  useEffect(() => {
    latest.current = { onClose, reduced };
  });

  useEffect(() => {
    const sheet = sheetRef.current;
    const scrim = scrimRef.current;
    const list = listRef.current;
    if (!open || !sheet || !scrim || !list) return;
    let press: Press | null = null;
    let settling: Animation[] = [];
    let frameAfterTouchEnd = 0;
    let closing = false;
    let dragged = false;

    const settle = (to: number, then?: () => void): void => {
      const from = { transform: sheet.style.transform || 'none', opacity: scrim.style.opacity || '1' };
      sheet.style.transform = to ? `translateY(${to}px)` : '';
      scrim.style.opacity = to ? '0' : '';
      if (latest.current.reduced) {
        if (then) frameAfterTouchEnd = requestAnimationFrame(then);
        return;
      }
      const timing = { duration: SETTLE_MS, easing: SETTLE_EASING };
      settling = [
        sheet.animate({ transform: [from.transform, sheet.style.transform || 'none'] }, timing),
        scrim.animate({ opacity: [from.opacity, scrim.style.opacity || '1'] }, timing),
      ];
      if (then) settling[0].finished.then(then, () => {});
    };

    const handlePointerDown = (event: PointerEvent): void => {
      dragged = false;
      if (press?.dragging || closing || !event.isPrimary || event.button !== 0) return;
      const inList = event.target instanceof Node && list.contains(event.target);
      if (inList && (event.pointerType === 'mouse' || list.scrollTop > 0)) return;
      const onScrollableList = inList && list.scrollHeight > list.clientHeight;
      press = { pointer: event.pointerId, downY: event.clientY, from: 0, onScrollableList, dragging: false, height: 0, offset: 0, trail: [] };
    };

    const handleSecondFinger = (event: PointerEvent): void => {
      if (!event.isPrimary && !press?.dragging) press = null;
    };

    const handlePointerMove = (event: PointerEvent): void => {
      if (event.pointerId !== press?.pointer) return;
      if (event.buttons === 0) {
        press = null;
        return;
      }
      const moved = event.clientY - press.downY;
      if (!press.dragging) {
        if (!drags(press, moved)) {
          const scrollsList = Math.abs(moved) >= SLOP;
          if (scrollsList) press = null;
          return;
        }
        press.from = new DOMMatrixReadOnly(getComputedStyle(sheet).transform).m42;
        for (const animation of settling) animation.cancel();
        press.dragging = true;
        press.height = sheet.offsetHeight;
        sheet.setPointerCapture(event.pointerId);
      }
      const pulled = press.from + moved;
      press.offset = Math.round(pulled >= 0 ? pulled : pulled / (2 - pulled / STRETCH));
      press.trail = [...press.trail.filter((point) => event.timeStamp - point.time <= FLICK_WINDOW_MS), { y: event.clientY, time: event.timeStamp }];
      sheet.style.transform = `translateY(${press.offset}px)`;
      scrim.style.opacity = String(Math.min(1, Math.max(0, 1 - press.offset / press.height)));
    };

    const handlePointerUp = (event: PointerEvent): void => {
      if (event.pointerId !== press?.pointer) return;
      const { dragging, offset, height, trail } = press;
      press = null;
      if (!dragging) return;
      dragged = true;
      const recent = trail.filter((point) => event.timeStamp - point.time <= FLICK_WINDOW_MS);
      const speed = recent.length > 1 ? (recent[recent.length - 1].y - recent[0].y) / (event.timeStamp - recent[0].time) : 0;
      if (offset > height * CLOSE_SHARE || (offset > 0 && speed >= FLICK_SPEED)) {
        closing = true;
        settle(height, () => latest.current.onClose());
      } else {
        settle(0);
      }
    };

    const handlePointerCancel = (event: PointerEvent): void => {
      if (event.pointerId !== press?.pointer || (event.type === 'lostpointercapture' && event.target !== sheet)) return;
      const { dragging } = press;
      press = null;
      if (dragging) settle(0);
    };

    const handleTouchMove = (event: TouchEvent): void => {
      if (!press || !event.cancelable) return;
      if (!press.onScrollableList || drags(press, event.touches[0].clientY - press.downY)) event.preventDefault();
    };

    const handleTouchEnd = (event: TouchEvent): void => {
      if ((dragged || press?.dragging) && event.cancelable) event.preventDefault();
    };

    const handleClick = (event: MouseEvent): void => {
      const madeWithoutPointer = event.detail === 0;
      if (!dragged || madeWithoutPointer) return;
      dragged = false;
      event.stopPropagation();
      event.preventDefault();
    };

    const listening = new AbortController();
    const options = { signal: listening.signal };
    sheet.addEventListener('pointerdown', handlePointerDown, options);
    window.addEventListener('pointerdown', handleSecondFinger, options);
    sheet.addEventListener('pointermove', handlePointerMove, options);
    sheet.addEventListener('pointerup', handlePointerUp, options);
    sheet.addEventListener('pointercancel', handlePointerCancel, options);
    sheet.addEventListener('lostpointercapture', handlePointerCancel, options);
    sheet.addEventListener('touchmove', handleTouchMove, { ...options, passive: false });
    sheet.addEventListener('touchend', handleTouchEnd, options);
    sheet.addEventListener('click', handleClick, { ...options, capture: true });
    return () => {
      listening.abort();
      cancelAnimationFrame(frameAfterTouchEnd);
      for (const animation of settling) animation.cancel();
    };
  }, [open]);

  return { sheetRef, scrimRef, listRef };
}
