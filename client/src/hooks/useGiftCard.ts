import { useEffect, useState } from 'react';

import { flightTarget, useGiftReveal } from './useGiftReveal';
import { useReducedMotion } from './useMotion';
import { playSound, wakeSounds } from './useSounds';
import { usePlayer } from '../store/player';

import { middleOf } from '../lib/geometry';

import { GIFT_BEATS } from '../constants/animations';

import type { Gift } from '../types/api';
import type { RefObject } from 'react';

const CLOSE_MS = 200;

interface UseGiftCardResult {
  done: boolean;
  skipped: boolean;
  skip: () => void;
  more: boolean;
  failed: boolean;
  claiming: boolean;
  closing: boolean;
  next: () => void;
  collect: () => void;
}

export function useGiftCard(gift: Gift, glyphRef: RefObject<HTMLElement | null>): UseGiftCardResult {
  const reduced = useReducedMotion();
  const gifts = usePlayer((state) => state.gifts);
  const claiming = useGiftReveal((state) => state.claiming);
  const failed = useGiftReveal((state) => state.failed);
  const [skipped, setSkipped] = useState<number | null>(null);
  const [played, setPlayed] = useState<number | null>(null);
  const [closing, setClosing] = useState(false);
  const failedShown = failed !== null && gifts.some((waiting) => waiting.id === failed);
  const id = gift.id;
  const worded = !!gift.message;

  useEffect(() => {
    const timer = window.setTimeout(() => setPlayed(id), worded ? GIFT_BEATS.done : GIFT_BEATS.message);
    return () => window.clearTimeout(timer);
  }, [id, worded]);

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

  useEffect(() => {
    if (failed !== null && !failedShown) useGiftReveal.getState().close();
  }, [failed, failedShown]);

  useEffect(() => {
    if (!closing) return;
    const timer = window.setTimeout(useGiftReveal.getState().close, CLOSE_MS);
    return () => window.clearTimeout(timer);
  }, [closing]);

  const collect = (): void => {
    if (closing || claiming) return;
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
    next: () => {
      if (!closing) void useGiftReveal.getState().claim();
    },
    collect,
  };
}
