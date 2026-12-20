import { useEffect, useRef } from 'react';

import { useReducedMotion } from './useMotion';

import type { RefObject } from 'react';

/** How far a press moves (px) before it drags, so a tap on one of the sheet's controls still lands. */
const SLOP = 6;

/** A release past this share of the sheet's height closes it. */
const CLOSE_SHARE = 1 / 3;

/** A release moving down this fast (px per ms) closes it however far it went. */
const FLICK_SPEED = 0.5;

/** How far back from a release (ms) its speed is measured, so a finger that stopped before letting go doesn't flick. */
const FLICK_WINDOW_MS = 100;

/** The most the sheet rises above its rest (px), however far it's pulled up. */
const STRETCH = 40;

/** How long the sheet takes back to its rest, or the rest of the way down (ms), like the interface's fades. */
const SETTLE_MS = 200;

/** The settle's easing: fast at first, then easing out. */
const SETTLE_EASING = 'cubic-bezier(0.32, 0.72, 0, 1)';

/** A press on the sheet, which drags it once it has moved past the slop. */
interface Press {
  pointer: number;
  /** Where it went down (px from the window's top). */
  downY: number;
  /** Where the sheet was as the drag began (px below its rest), mid settle or 0. */
  from: number;
  /** Whether it went down on a list that can scroll, which keeps the moves up. */
  scrolls: boolean;
  dragging: boolean;
  /** The sheet's height as the drag began (px). */
  height: number;
  /** How far the sheet sits below its rest (px), above it while negative. */
  offset: number;
  /** The recent moves, for the release's speed. */
  trail: Array<{ y: number; time: number }>;
}

/**
 * Whether a press drags at a move: once it has, or once past the slop any way but up a list that can scroll.
 * @param press - The press, which may be dragging already
 * @param moved - How far it has moved since it went down (px, up while negative)
 * @returns True when the sheet takes the move
 */
const drags = (press: Press, moved: number): boolean => press.dragging || (Math.abs(moved) >= SLOP && !(press.scrolls && moved < 0));

/** The parts of the sheet the drag moves and reads. */
interface UseSheetDragResult {
  sheetRef: RefObject<HTMLDivElement | null>;
  scrimRef: RefObject<HTMLDivElement | null>;
  listRef: RefObject<HTMLDivElement | null>;
}

/**
 * Drags a phone's sheet down to close it, or back to its rest when let go early.
 * @param open - Whether the sheet is open
 * @param onClose - The sheet's own close, called once a drag has taken it the rest of the way down
 * @returns Refs for the sheet, its scrim, which fades as the sheet goes down, and the list it scrolls
 */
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
    // A close under Reduce motion, a frame on.
    let frame = 0;
    let closing = false;
    // A press that dragged ends with no click, even where the browser would still count it as a tap.
    let dragged = false;

    /**
     * Moves the sheet to its rest, or down out of sight, eased unless motion is reduced.
     * @param to - Where it goes below its rest (px), 0 for the rest
     * @param then - Runs once it's there, unless the sheet has closed meanwhile
     */
    const settle = (to: number, then?: () => void): void => {
      const from = { transform: sheet.style.transform || 'none', opacity: scrim.style.opacity || '1' };
      sheet.style.transform = to ? `translateY(${to}px)` : '';
      scrim.style.opacity = to ? '0' : '';
      // Under Reduce motion it lands at once, and closing waits a frame, so the release's touchend finds the sheet.
      if (latest.current.reduced) {
        if (then) frame = requestAnimationFrame(then);
        return;
      }
      const timing = { duration: SETTLE_MS, easing: SETTLE_EASING };
      settling = [
        sheet.animate({ transform: [from.transform, sheet.style.transform || 'none'] }, timing),
        scrim.animate({ opacity: [from.opacity, scrim.style.opacity || '1'] }, timing),
      ];
      // A sheet that closes another way meanwhile cancels the settle, and its close has already run.
      if (then) settling[0].finished.then(then, () => {});
    };

    const handlePointerDown = (event: PointerEvent): void => {
      dragged = false;
      if (press?.dragging || closing || !event.isPrimary || event.button !== 0) return;
      const inList = event.target instanceof Node && list.contains(event.target);
      // The list keeps a mouse, and a finger once it has scrolled down, for its own scrolling.
      if (inList && (event.pointerType === 'mouse' || list.scrollTop > 0)) return;
      const scrolls = inList && list.scrollHeight > list.clientHeight;
      press = { pointer: event.pointerId, downY: event.clientY, from: 0, scrolls, dragging: false, height: 0, offset: 0, trail: [] };
    };

    const handlePointerMove = (event: PointerEvent): void => {
      if (event.pointerId !== press?.pointer) return;
      // A mouse let go off the sheet before it dragged comes back with nothing pressed, and its press is over.
      if (event.buttons === 0) {
        press = null;
        return;
      }
      const moved = event.clientY - press.downY;
      if (!press.dragging) {
        if (!drags(press, moved)) {
          // Past the slop, a move up a list that can scroll is the list's own.
          if (Math.abs(moved) >= SLOP) press = null;
          return;
        }
        // A drag that catches the sheet mid settle takes it on from where it is by now.
        press.from = new DOMMatrixReadOnly(getComputedStyle(sheet).transform).m42;
        for (const animation of settling) animation.cancel();
        press.dragging = true;
        press.height = sheet.offsetHeight;
        sheet.setPointerCapture(event.pointerId);
      }
      // Above its rest the sheet follows half the pull, and less the further it goes, up to STRETCH. Whole pixels keep
      // its edge from blurring into the strip under it.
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

    // A press the browser takes back, or whose capture goes, springs back.
    const handlePointerCancel = (event: PointerEvent): void => {
      if (event.pointerId !== press?.pointer || (event.type === 'lostpointercapture' && event.target !== sheet)) return;
      const { dragging } = press;
      press = null;
      if (dragging) settle(0);
    };

    // A move the sheet takes never scrolls its list or the page as well, even where the browser sends it before the
    // press's own. Off a list that can scroll, every move is the sheet's from the first, so no browser starts a scroll
    // within the slop.
    const handleTouchMove = (event: TouchEvent): void => {
      if (!press || !event.cancelable) return;
      if (!press.scrolls || drags(press, event.touches[0].clientY - press.downY)) event.preventDefault();
    };

    // A touch's click would land wherever it lifts, as on the scrim past the sheet's top or on the page once the sheet
    // has gone, so it's never made.
    const handleTouchEnd = (event: TouchEvent): void => {
      if ((dragged || press?.dragging) && event.cancelable) event.preventDefault();
    };

    // A mouse's click comes to the sheet. One from a key or a screen reader comes with no press, and always lands.
    const handleClick = (event: MouseEvent): void => {
      if (!dragged || event.detail === 0) return;
      dragged = false;
      event.stopPropagation();
      event.preventDefault();
    };

    const listening = new AbortController();
    const options = { signal: listening.signal };
    sheet.addEventListener('pointerdown', handlePointerDown, options);
    sheet.addEventListener('pointermove', handlePointerMove, options);
    sheet.addEventListener('pointerup', handlePointerUp, options);
    sheet.addEventListener('pointercancel', handlePointerCancel, options);
    sheet.addEventListener('lostpointercapture', handlePointerCancel, options);
    sheet.addEventListener('touchmove', handleTouchMove, { ...options, passive: false });
    sheet.addEventListener('touchend', handleTouchEnd, options);
    sheet.addEventListener('click', handleClick, { ...options, capture: true });
    return () => {
      listening.abort();
      cancelAnimationFrame(frame);
      for (const animation of settling) animation.cancel();
    };
  }, [open]);

  return { sheetRef, scrimRef, listRef };
}
