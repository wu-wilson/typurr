import { useLayoutEffect, useMemo, useRef } from 'react';
import { useLocation, useNavigate, useNavigationType } from 'react-router';

import { useCafeView } from './useCafeView';

import { focusMain, isFocusLost } from '../lib/focus';

interface CafePlace {
  scrollY: number;
  pan: number;
  focus: string | null;
}

let pending: CafePlace | null = null;

let unmetPlace: CafePlace | null = null;

let openedBy: string | null = null;

const roomFrame = (): Element | null => document.querySelector('[data-room]')?.parentElement ?? null;

const placeNow = (focus: string | null): CafePlace => ({ scrollY: window.scrollY, pan: roomFrame()?.scrollLeft ?? 0, focus });

function tile(catId: string): string {
  return `[data-cat="${catId}"]`;
}

function roomLink(catId: string): string {
  return `a[href="/cafe/${catId}"]:not([data-cat])`;
}

function opener(catId: string, byRoom: boolean): string {
  return byRoom ? `${roomLink(catId)}, ${tile(catId)}` : tile(catId);
}

function restore(place: CafePlace): void {
  queueMicrotask(() => {
    window.scrollTo({ top: place.scrollY, behavior: 'instant' });
    roomFrame()?.scrollTo({ left: place.pan, behavior: 'instant' });
    const target = place.focus ? document.querySelector<HTMLElement>(place.focus) : null;
    if (!target) {
      if (place.focus && isFocusLost()) focusMain();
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
  open: (catId: string, options?: { fromCafe?: boolean; replace?: boolean; byRoom?: boolean }) => void;
  close: () => void;
}

export function useCafeNav(): UseCafeNavResult {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  return useMemo(
    () => ({
      open: (catId, { fromCafe = true, replace = false, byRoom = false } = {}) => {
        const path = `/cafe/${catId}`;
        openedBy = opener(catId, byRoom);
        if (fromCafe) pending = placeNow(openedBy);
        else if (pending) pending = { ...pending, focus: openedBy };
        navigate(path, { replace: replace || path === pathname });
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

  useLayoutEffect(() => {
    const fresh = !drawn.current;
    drawn.current = true;
    const closedThroughHistory = back && !fresh && !open;
    const place = pending ?? (closedThroughHistory && openedBy && isFocusLost() ? placeNow(openedBy) : null);
    pending = null;
    if (!open) openedBy = null;
    else if (back) openedBy = tile(open);
    const choosing = useCafeView.getState().draft !== null;
    const opensAtItsTop = fresh && !back && !choosing;
    if (!place || opensAtItsTop) return;
    restore(open || choosing ? { ...place, focus: null } : place);
  }, [key]);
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
