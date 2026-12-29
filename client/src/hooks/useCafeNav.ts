import { useLayoutEffect, useMemo, useRef } from 'react';
import { useLocation, useNavigate, useNavigationType } from 'react-router';

import { routerEntryIndex } from './useBack';
import { useCafeView } from './useCafeView';

import { focusMain, isFocusLost } from '../lib/focus';

interface CafeScroll {
  y: number;
  pan: number;
}

interface CafePlace {
  scroll?: CafeScroll;
  focus: string | null;
}

let pending: CafePlace | null = null;

const leftAt = new Map<string, CafeScroll>();

let lastLeft = '';

let phoneCatIndex = 0;

let unmetPlace: CafePlace | null = null;

let openedBy: string | null = null;

const roomFrame = (): Element | null => document.querySelector('[data-room]')?.parentElement ?? null;

const scrollNow = (): CafeScroll => ({ y: window.scrollY, pan: roomFrame()?.scrollLeft ?? 0 });

const placeNow = (focus: string | null): CafePlace => ({ scroll: scrollNow(), focus });

function tile(catId: string): string {
  return `[data-cat="${catId}"]`;
}

function roomLink(catId: string): string {
  return `a[href="/cafe/${catId}"]:not([data-cat])`;
}

function useOpener(catId: string | null): string | null {
  const { state }: { state: unknown } = useLocation();
  if (!catId) return null;
  const byRoom = typeof state === 'object' && state !== null && 'byRoom' in state && state.byRoom === true;
  return byRoom ? `${roomLink(catId)}, ${tile(catId)}` : tile(catId);
}

function restore({ scroll, focus }: CafePlace): void {
  queueMicrotask(() => {
    if (scroll) {
      window.scrollTo({ top: scroll.y, behavior: 'instant' });
      roomFrame()?.scrollTo({ left: scroll.pan, behavior: 'instant' });
    }
    const target = focus ? document.querySelector<HTMLElement>(focus) : null;
    if (!target) {
      if (focus && isFocusLost()) focusMain();
      return;
    }
    target.focus({ preventScroll: true });
    requestAnimationFrame(() => target.scrollIntoView({ block: 'nearest' }));
  });
}

export function openInPlace(event: React.MouseEvent, open: () => void): void {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  open();
}

export function dismissNotMet(): void {
  unmetPlace = null;
  useCafeView.getState().setNotMet(null);
}

interface UseCafeNavResult {
  open: (catId: string, options?: { replace?: boolean; byRoom?: boolean }) => void;
  close: () => void;
}

export function useCafeNav(): UseCafeNavResult {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  return useMemo(
    () => ({
      open: (catId, { replace = false, byRoom = false } = {}) => {
        const path = `/cafe/${catId}`;
        pending = placeNow(null);
        navigate(path, { replace: replace || path === pathname, state: { byRoom } });
      },
      close: () => {
        pending = placeNow(openedBy);
        navigate('/cafe');
      },
    }),
    [navigate, pathname],
  );
}

export function useCafeReturn(open: string | null): void {
  const { key } = useLocation();
  const back = useNavigationType() === 'POP';
  const drawn = useRef(false);
  const entry = useRef(key);
  const openerNow = useOpener(open);

  useLayoutEffect(() => {
    const fresh = !drawn.current;
    drawn.current = true;
    entry.current = key;
    const closedThroughHistory = back && !fresh && !open;
    const place = pending ?? (closedThroughHistory && openedBy && isFocusLost() ? placeNow(openedBy) : null);
    pending = null;
    openedBy = openerNow;
    const choosing = useCafeView.getState().draft !== null;
    const opensAtItsTop = fresh && !back && !choosing;
    const forwardFromPhoneCat = fresh && back && routerEntryIndex() > phoneCatIndex;
    if (!place || opensAtItsTop || forwardFromPhoneCat) return;
    const scroll = fresh ? leftAt.get(back ? key : lastLeft) : place.scroll;
    restore({ scroll, focus: open || choosing ? null : place.focus });
  }, [key]);

  useLayoutEffect(
    () => () => {
      const scroll = roomFrame() ? scrollNow() : unmetPlace?.scroll;
      if (!scroll) return;
      lastLeft = entry.current;
      leftAt.set(lastLeft, scroll);
    },
    [],
  );
}

export function useCatReturn(catId: string): void {
  const focus = useOpener(catId);

  useLayoutEffect(() => {
    pending = { focus };
    phoneCatIndex = routerEntryIndex();
  }, [focus]);
}

export interface UseNotMetResult {
  open: string | null;
  show: (catId: string) => void;
  close: () => void;
}

export function useNotMet(catOpen: string | null): UseNotMetResult {
  const open = useCafeView((state) => state.notMet);
  const navigate = useNavigate();
  const { key } = useLocation();
  const was = useRef(open);
  const route = useRef({ key, catOpen });

  useLayoutEffect(() => {
    const before = route.current;
    route.current = { key, catOpen };
    const followedCafeLink = before.key !== key && before.catOpen === null && catOpen === null;
    if (followedCafeLink) dismissNotMet();
  }, [key, catOpen]);

  useLayoutEffect(() => {
    const closed = was.current !== null && open === null;
    was.current = open;
    const place = unmetPlace;
    if (!closed) return;
    unmetPlace = null;
    if (place) restore(place);
    else if (isFocusLost()) focusMain();
  }, [open]);

  return {
    open,
    show: (catId) => {
      unmetPlace = placeNow(`[data-unmet="${catId}"], ${tile(catId)}`);
      useCafeView.getState().setNotMet(catId);
      if (!catOpen) return;
      pending = placeNow(null);
      navigate('/cafe');
    },
    close: () => useCafeView.getState().setNotMet(null),
  };
}
