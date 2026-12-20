import { useEffect, useState } from 'react';

import { flightTarget, useGiftReveal } from './useGiftReveal';
import { useReducedMotion } from './useMotion';
import { usePlayer } from '../store/player';

import { GIFT_BEATS } from '../constants/animations';

import type { Gift } from '../types/api';
import type { RefObject } from 'react';

/** How long the card takes to fade as it closes (ms), as `gift-out` in index.css does. */
const CLOSE_MS = 200;

/** Result of {@link useGiftCard}. */
interface UseGiftCardResult {
  /** The gift's beats are over, by time, a skip or Reduce motion, so the card is whole. */
  done: boolean;
  /** The beats were skipped, so what comes in comes at once. */
  skipped: boolean;
  /** Shows the card whole at once. */
  skip: () => void;
  /** More gifts wait, so a press goes on to the next rather than collecting. */
  more: boolean;
  /** A claim didn't go through, and its gift still waits. */
  failed: boolean;
  /** A claim is out, the first gift's or the next one's. */
  claiming: boolean;
  /** The card is fading as its kibble flies to the header. */
  closing: boolean;
  /** Claims the oldest gift waiting and puts it on the card, or says it didn't open. */
  next: () => void;
  /** Closes the card, the kibble flying from its glyph to the header's. */
  collect: () => void;
}

/**
 * Runs a gift's card: its beats, the claims, and the close that sends the kibble to the header.
 * @param gift - The gift on the card once its claim is in, or null while the first claim is out or didn't go through
 * @param glyphRef - The card's kibble glyph, where the flight sets off
 * @returns Where the card stands and what a press on it does
 */
export function useGiftCard(gift: Gift | null, glyphRef: RefObject<HTMLElement | null>): UseGiftCardResult {
  const reduced = useReducedMotion();
  const gifts = usePlayer((state) => state.gifts);
  const claiming = useGiftReveal((state) => state.claiming);
  const failed = useGiftReveal((state) => state.failed);
  // Each by the gift it was for, so the next gift starts its beats afresh.
  const [skipped, setSkipped] = useState<number | null>(null);
  const [played, setPlayed] = useState<number | null>(null);
  const [closing, setClosing] = useState(false);
  const failedShown = failed !== null && gifts.some((waiting) => waiting.id === failed);
  const id = gift?.id ?? null;
  const worded = !!gift?.message;

  // The beats count from the gift's claim coming in. With no message, the card is whole at the message's beat.
  useEffect(() => {
    if (id === null) return;
    const timer = window.setTimeout(() => setPlayed(id), worded ? GIFT_BEATS.done : GIFT_BEATS.message);
    return () => window.clearTimeout(timer);
  }, [id, worded]);

  // A first gift that left the list without opening here, taken back or claimed in another tab, leaves nothing on the
  // card, which closes.
  useEffect(() => {
    if (id === null && !claiming && !failedShown) useGiftReveal.getState().close();
  }, [id, claiming, failedShown]);

  // The card fades, then closes.
  useEffect(() => {
    if (!closing) return;
    const timer = window.setTimeout(useGiftReveal.getState().close, CLOSE_MS);
    return () => window.clearTimeout(timer);
  }, [closing]);

  // The glyph flies as the card fades, unless motion is reduced or there's no gift or header kibble for it. Esc waits
  // out a claim on its way, so a gift it claims always plays its card.
  const collect = (): void => {
    if (closing || claiming) return;
    const box = glyphRef.current?.getBoundingClientRect();
    if (reduced || !box || !flightTarget()) {
      useGiftReveal.getState().close();
      return;
    }
    useGiftReveal.getState().fly({ x: box.left + box.width / 2, y: box.top + box.height / 2 });
    setClosing(true);
  };

  return {
    done: id !== null && (reduced || skipped === id || played === id),
    skipped: id !== null && skipped === id,
    skip: () => setSkipped(id),
    more: gifts.length > 0 && !failedShown,
    failed: failedShown,
    claiming,
    closing,
    // A card fading out claims nothing more, since it would close with that gift's card unplayed.
    next: () => {
      if (!closing) void useGiftReveal.getState().claim();
    },
    collect,
  };
}
