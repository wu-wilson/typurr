import { useLayoutEffect, useMemo, useRef } from 'react';
import { useLocation, useNavigate, useNavigationType } from 'react-router';

import { useBreakpoint } from './useBreakpoint';
import { useCafeView } from './useCafeView';

import { focusMain, isFocusLost } from '../lib/focus';

/** Where the cafe was: its scroll, how far its room was panned, and what to focus on the way back, as a selector. */
interface CafePlace {
  scrollY: number;
  /** In CSS pixels, 0 for a room that fits its screen. */
  pan: number;
  focus: string | null;
}

/** The cafe's place when a cat's page opened or closed, put back after the route changes. */
let pending: CafePlace | null = null;

/** The cafe's place when `NotMet` opened, put back when it closes. */
let unmetPlace: CafePlace | null = null;

/** A cat's page opened by its cat in the room, as its history entry keeps it. */
const FROM_ROOM = 'room';

/**
 * What pans the cafe's room where it's wider than its screen.
 * @returns The room's frame, or null while no room shows
 */
const roomFrame = (): Element | null => document.querySelector('[data-room]')?.parentElement ?? null;

/**
 * Notes where the cafe is now.
 * @param focus - What to focus on the way back, as a selector, or null for nothing
 * @returns The cafe's place
 */
const placeNow = (focus: string | null): CafePlace => ({ scrollY: window.scrollY, pan: roomFrame()?.scrollLeft ?? 0, focus });

/**
 * A cat's tile in the grid.
 * @param catId - The cat
 * @returns The tile's selector
 */
function tile(catId: string): string {
  return `[data-cat="${catId}"]`;
}

/**
 * A cat's link in the room, which for Naru is the bed for two while Sasu shares it.
 * @param catId - The cat
 * @returns The link's selector
 */
function roomLink(catId: string): string {
  return `a[href="/cafe/${catId}"]:not([data-cat])`;
}

/**
 * What opened a cat's page: its cat in the room while it's still out, found first as the room comes first, or its tile.
 * @param catId - The cat
 * @param byRoom - Whether its cat in the room opened it
 * @returns The selector
 */
function opener(catId: string, byRoom: boolean): string {
  return byRoom ? `${roomLink(catId)}, ${tile(catId)}` : tile(catId);
}

/**
 * Puts the cafe's scroll and pan back and focuses what it names, brought into view when moving between cats left it out.
 * @param place - The cafe's scroll and pan, and what to focus
 */
function restore(place: CafePlace): void {
  // The layout effects this follows also scroll a new route to the top, and measure a cafe drawn again, whose pan marks
  // move the grid and whose room pans to its start. So it waits a microtask for them to finish, which still runs before
  // the next paint.
  queueMicrotask(() => {
    window.scrollTo({ top: place.scrollY, behavior: 'instant' });
    roomFrame()?.scrollTo({ left: place.pan, behavior: 'instant' });
    const target = place.focus ? document.querySelector<HTMLElement>(place.focus) : null;
    if (!target) {
      // A cat unlocked elsewhere has no tile under the Locked filter, so focus that fell with its `NotMet` goes to `main`.
      if (place.focus && isFocusLost()) focusMain();
      return;
    }
    target.focus({ preventScroll: true });
    // Going back, the browser puts back the scroll it kept for the cafe once the route changes, so this waits a frame.
    requestAnimationFrame(() => target.scrollIntoView({ block: 'nearest' }));
  });
}

/**
 * Opens a cat's page in place on a plain click of a link to it, so the cafe keeps its place.
 * @param event - The click, which a modifier, like opening a new tab, leaves to the browser
 * @param open - Opens the page in place
 */
export function openInPlace(event: React.MouseEvent, open: () => void): void {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  open();
}

/** Closes `NotMet` without putting the cafe back, as a cat's page, choosing who's out or the Cafe link takes over. */
export function dismissNotMet(): void {
  unmetPlace = null;
  useCafeView.getState().setNotMet(null);
}

/** Result of {@link useCafeNav}. */
interface UseCafeNavResult {
  /** Opens a cat's page in `NotMet`'s place, and from the cafe keeps the cafe's place for the way back. */
  open: (catId: string, options?: { fromCafe?: boolean; replace?: boolean; byRoom?: boolean }) => void;
  /** Closes a cat's panel back to the cafe where it was, focusing what opened it: its cat in the room, or its tile. */
  close: (catId: string) => void;
}

/**
 * Moves between the cafe and its cats' pages, keeping the cafe's place and putting focus back on what opened a page.
 * @returns The ways to open and close a cat's page
 */
export function useCafeNav(): UseCafeNavResult {
  const navigate = useNavigate();
  const { pathname, state } = useLocation();
  const traveled = useNavigationType() === 'POP';
  // A page reached through history, or by its address, goes back to its tile.
  const fromRoom = state === FROM_ROOM && !traveled;
  const phone = useBreakpoint() === 'phone';

  return useMemo(
    () => ({
      open: (catId, { fromCafe = true, replace = false, byRoom = false } = {}) => {
        const path = `/cafe/${catId}`;
        // From desktop up the panel takes focus as it opens, with the cafe still under it. A phone's page takes the
        // cafe's place, so its way back focuses what opened it, or the tile of the cat it moved to.
        const focus = phone ? opener(catId, byRoom) : null;
        if (fromCafe) pending = placeNow(focus);
        else if (pending) pending = { ...pending, focus };
        // Moving between cats, or opening the page already showing, replaces it in history, so Back returns to the
        // cafe. `byRoom` marks a page its cat in the room opened, so closing it goes back there.
        navigate(path, { replace: replace || path === pathname, state: byRoom ? FROM_ROOM : null });
      },
      close: (catId) => {
        pending = placeNow(opener(catId, fromRoom));
        navigate('/cafe');
      },
    }),
    [navigate, pathname, fromRoom, phone],
  );
}

/** Puts the cafe back where it was after a cat's page opens or closes. */
export function useCafeReturn(): void {
  const { key } = useLocation();
  const back = useNavigationType() === 'POP';
  const drawn = useRef(false);

  useLayoutEffect(() => {
    const place = pending;
    pending = null;
    const fresh = !drawn.current;
    drawn.current = true;
    const choosing = useCafeView.getState().draft !== null;
    // A phone's page takes the cafe's place, so a cafe drawn again puts it back only on the way back from that page or
    // as it leaves to choose who's out, and reached any other way it opens like any page.
    if (!place || (fresh && !back && !choosing)) return;
    // A cat's page that left to choose who's out leaves focus to the bar.
    restore(choosing ? { ...place, focus: null } : place);
  }, [key]);
}

/** Result of {@link useNotMet}. */
export interface UseNotMetResult {
  /** The cat whose `NotMet` is open, or null when it's closed. */
  open: string | null;
  show: (catId: string) => void;
  close: () => void;
  /** Closes it without putting the cafe back, as choosing who's out does, since its bar takes focus. */
  dismiss: () => void;
}

/**
 * `NotMet`, opened in place from a cat's tile, and closed back to the cafe where it was, with focus on the tile.
 * @param catOpen - The cat whose page is open beside the grid, if any
 * @returns Which cat's `NotMet` is open, and the ways to open and close it
 */
export function useNotMet(catOpen: string | null): UseNotMetResult {
  const open = useCafeView((state) => state.notMet);
  const navigate = useNavigate();
  const { key } = useLocation();
  const was = useRef(open);
  const route = useRef({ key, catOpen });

  // The Cafe link followed from the cafe closes `NotMet` without putting the cafe back, as it closes a cat's page. Only
  // that link moves from `/cafe` to `/cafe`, since every other way to the cafe comes from a cat's page.
  useLayoutEffect(() => {
    const before = route.current;
    route.current = { key, catOpen };
    if (before.key !== key && before.catOpen === null && catOpen === null) dismissNotMet();
  }, [key, catOpen]);

  // Closed, it puts the cafe back. Dismissed, focus that fell with it goes to the page, as on a route change.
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
      // Its tile, or the one it has once the cat is unlocked elsewhere, which closes this.
      unmetPlace = placeNow(`[data-unmet="${catId}"], ${tile(catId)}`);
      useCafeView.getState().setNotMet(catId);
      // The URL stays the cafe's, so from a cat's page it goes back to `/cafe` first.
      if (!catOpen) return;
      pending = placeNow(null);
      navigate('/cafe');
    },
    close: () => useCafeView.getState().setNotMet(null),
    dismiss: dismissNotMet,
  };
}
