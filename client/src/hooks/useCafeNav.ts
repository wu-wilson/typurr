import { useLayoutEffect, useMemo, useRef } from 'react';
import { useLocation, useNavigate, useNavigationType } from 'react-router';

import { useCafeView } from './useCafeView';

import { focusMain, isFocusLost } from '../lib/focus';

interface CafePlace {
  scrollY: number;
  pan: number;
  focusSelector: string | null;
}

let pendingPlace: CafePlace | null = null;

let placeUnderNotMet: CafePlace | null = null;

let openerSelector: string | null = null;

const roomFrame = (): Element | null => document.querySelector('[data-room]')?.parentElement ?? null;

const placeNow = (focusSelector: string | null): CafePlace => ({ scrollY: window.scrollY, pan: roomFrame()?.scrollLeft ?? 0, focusSelector });

function tileSelector(catId: string): string {
  return `[data-cat="${catId}"]`;
}

function roomLinkSelector(catId: string): string {
  return `a[href="/cafe/${catId}"]:not([data-cat])`;
}

function openerFor(catId: string, byRoom: boolean): string {
  return byRoom ? `${roomLinkSelector(catId)}, ${tileSelector(catId)}` : tileSelector(catId);
}

const afterLayoutEffects = (run: () => void): void => queueMicrotask(run);

const afterScrollRestoration = (run: () => void): void => {
  requestAnimationFrame(run);
};

function restore(place: CafePlace): void {
  afterLayoutEffects(() => {
    window.scrollTo({ top: place.scrollY, behavior: 'instant' });
    roomFrame()?.scrollTo({ left: place.pan, behavior: 'instant' });
    const target = place.focusSelector ? document.querySelector<HTMLElement>(place.focusSelector) : null;
    if (!target) {
      if (place.focusSelector && isFocusLost()) focusMain();
      return;
    }
    target.focus({ preventScroll: true });
    afterScrollRestoration(() => target.scrollIntoView({ block: 'nearest' }));
  });
}

export function openInPlace(event: React.MouseEvent, open: () => void): void {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  open();
}

export function dismissNotMet(): void {
  placeUnderNotMet = null;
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
        openerSelector = openerFor(catId, byRoom);
        if (fromCafe) pendingPlace = placeNow(openerSelector);
        else if (pendingPlace) pendingPlace = { ...pendingPlace, focusSelector: openerSelector };
        navigate(path, { replace: replace || path === pathname });
      },
      close: () => {
        pendingPlace = placeNow(openerSelector);
        navigate('/cafe');
      },
    }),
    [navigate, pathname],
  );
}

export function useCafeReturn(openCat: string | null): void {
  const { key } = useLocation();
  const viaHistory = useNavigationType() === 'POP';
  const drawn = useRef(false);

  useLayoutEffect(() => {
    const firstDraw = !drawn.current;
    drawn.current = true;
    const closedThroughHistory = viaHistory && !firstDraw && !openCat && isFocusLost();
    const place = pendingPlace ?? (closedThroughHistory && openerSelector ? placeNow(openerSelector) : null);
    pendingPlace = null;
    if (!openCat) openerSelector = null;
    else if (viaHistory) openerSelector = tileSelector(openCat);
    const choosing = useCafeView.getState().draft !== null;
    const opensAtItsTop = firstDraw && !viaHistory && !choosing;
    if (!place || opensAtItsTop) return;
    const focusIsPlaced = openCat || choosing;
    restore(focusIsPlaced ? { ...place, focusSelector: null } : place);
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
  const lastOpen = useRef(open);
  const lastRoute = useRef({ key, catOpen });

  useLayoutEffect(() => {
    const before = lastRoute.current;
    lastRoute.current = { key, catOpen };
    const followedCafeLink = before.key !== key && before.catOpen === null && catOpen === null;
    if (followedCafeLink) dismissNotMet();
  }, [key, catOpen]);

  useLayoutEffect(() => {
    const closed = lastOpen.current !== null && open === null;
    lastOpen.current = open;
    const place = placeUnderNotMet;
    if (!closed) return;
    placeUnderNotMet = null;
    if (place) restore(place);
    else if (isFocusLost()) focusMain();
  }, [open]);

  return {
    open,
    show: (catId) => {
      placeUnderNotMet = placeNow(`[data-unmet="${catId}"], ${tileSelector(catId)}`);
      useCafeView.getState().setNotMet(catId);
      if (!catOpen) return;
      pendingPlace = placeNow(null);
      navigate('/cafe');
    },
    close: () => useCafeView.getState().setNotMet(null),
  };
}
