import { useEffect, useState } from 'react';

import { flightTarget, useGiftReveal } from './useGiftReveal';
import { useReducedMotion } from './useMotion';
import { playSound, wakeSounds } from './useSounds';
import { usePlayer } from '../store/player';

import { middleOf } from '../lib/geometry';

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
  /** The claim for the gift on the card is out, so a press can't collect it yet. */
  claiming: boolean;
  /** The card is fading as its kibble flies to the header. */
  closing: boolean;
  /** Puts the next gift waiting on the card and claims it, or claims one that didn't open again. */
  next: () => void;
  /** Closes the card, the kibble flying from its glyph to the header's. */
  collect: () => void;
}

/**
 * Runs a gift's card: its beats, the claims, and the close that sends the kibble to the header.
 * @param gift - The gift on the card
 * @param glyphRef - The card's kibble glyph, where the flight sets off
 * @returns Where the card stands and what a press on it does
 */
export function useGiftCard(gift: Gift, glyphRef: RefObject<HTMLElement | null>): UseGiftCardResult {
  const reduced = useReducedMotion();
  const gifts = usePlayer((state) => state.gifts);
  const claiming = useGiftReveal((state) => state.claiming);
  const failed = useGiftReveal((state) => state.failed);
  // Each by the gift it was for, so the next gift starts its beats afresh.
  const [skipped, setSkipped] = useState<number | null>(null);
  const [played, setPlayed] = useState<number | null>(null);
  const [closing, setClosing] = useState(false);
  const failedShown = failed !== null && gifts.some((waiting) => waiting.id === failed);
  const id = gift.id;
  const worded = !!gift.message;

  // The beats count from the gift coming onto the card. With no message, the card is whole at the message's beat.
  useEffect(() => {
    const timer = window.setTimeout(() => setPlayed(id), worded ? GIFT_BEATS.done : GIFT_BEATS.message);
    return () => window.clearTimeout(timer);
  }, [id, worded]);

  // The kibble pours as the quantity counts up, once for each gift, and a press that moves past it fades it.
  const hushed = skipped === id;
  useEffect(() => {
    if (hushed || closing) return;
    let stop: (() => void) | undefined;
    const timer = window.setTimeout(() => {
      stop = playSound('giftOpen');
    }, GIFT_BEATS.count);
    return () => {
      window.clearTimeout(timer);
      stop?.();
    };
  }, [id, hushed, closing]);

  // A gift that didn't open here and has left the list since, claimed in another tab or taken back, closes its card.
  useEffect(() => {
    if (failed !== null && !failedShown) useGiftReveal.getState().close();
  }, [failed, failedShown]);

  // The card fades, then closes.
  useEffect(() => {
    if (!closing) return;
    const timer = window.setTimeout(useGiftReveal.getState().close, CLOSE_MS);
    return () => window.clearTimeout(timer);
  }, [closing]);

  // The glyph flies as the card fades, unless motion is reduced, the gift didn't open, or there's no header kibble for
  // it. Esc waits out a claim on its way, so a gift collected is always one that's claimed.
  const collect = (): void => {
    if (closing || claiming) return;
    // The audio rests while a gift stays open for long, so this press wakes it in time for the clink.
    wakeSounds();
    const from = middleOf(glyphRef.current);
    if (failedShown || reduced || !from || !flightTarget()) {
      if (!failedShown) playSound('giftCollect');
      useGiftReveal.getState().close();
      return;
    }
    useGiftReveal.getState().fly(from);
    setClosing(true);
  };

  return {
    done: reduced || hushed || played === id,
    skipped: hushed,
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
