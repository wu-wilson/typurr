import { useEffect, useState } from 'react';

import { flightTarget, useGiftReveal } from './useGiftReveal';
import { useReducedMotion } from './useMotion';
import { playSound, wakeSounds } from './useSounds';
import { usePlayer } from '../store/player';

import { middleOf } from '../lib/geometry';

import { GIFT_BEATS } from '../constants/animations';

import type { Gift } from '../types/api';
import type { RefObject } from 'react';

const GIFT_OUT_MS = 200;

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
  const [skippedGift, setSkippedGift] = useState<number | null>(null);
  const [playedGift, setPlayedGift] = useState<number | null>(null);
  const [closing, setClosing] = useState(false);
  const failedShown = failed !== null && gifts.some((waiting) => waiting.id === failed);
  const id = gift.id;
  const hasMessage = !!gift.message;

  useEffect(() => {
    const wholeAt = hasMessage ? GIFT_BEATS.done : GIFT_BEATS.message;
    const timer = window.setTimeout(() => setPlayedGift(id), wholeAt);
    return () => window.clearTimeout(timer);
  }, [id, hasMessage]);

  const skipped = skippedGift === id;
  useEffect(() => {
    if (skipped || closing) return;
    let fadeOut: (() => void) | undefined;
    const timer = window.setTimeout(() => {
      fadeOut = playSound('giftOpen');
    }, GIFT_BEATS.count);
    return () => {
      window.clearTimeout(timer);
      fadeOut?.();
    };
  }, [id, skipped, closing]);

  useEffect(() => {
    const failedGiftGone = failed !== null && !failedShown;
    if (failedGiftGone) useGiftReveal.getState().close();
  }, [failed, failedShown]);

  useEffect(() => {
    if (!closing) return;
    const timer = window.setTimeout(useGiftReveal.getState().close, GIFT_OUT_MS);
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
    done: reduced || skipped || playedGift === id,
    skipped,
    skip: () => setSkippedGift(id),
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
