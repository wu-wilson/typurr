import React, { useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

import { KibbleIcon } from '../common/Kibble';

import { useBreakpoint } from '../../hooks/useBreakpoint';
import { flightTarget, useGiftReveal } from '../../hooks/useGiftReveal';

import type { ScreenPoint } from '../../lib/geometry';

/** How long the glyph takes to reach the header (ms). */
const FLIGHT_MS = 500;

interface GiftFlightProps {
  /** Where it sets off, the middle of the card's glyph, in CSS pixels. */
  from: ScreenPoint;
}

/**
 * The kibble glyph flying from a gift's card to the header's kibble on an arc, which counts the gifts in as it lands.
 * @param props - Where it sets off
 * @returns The glyph, in a portal over the closing card
 */
export const GiftFlight: React.FC<GiftFlightProps> = ({ from }) => {
  const acrossRef = useRef<HTMLSpanElement>(null);
  const upRef = useRef<HTMLSpanElement>(null);
  // The header's own size (KibbleSlot), which it lands at, shrinking from 1.5 times as it flies.
  const size = useBreakpoint() === 'phone' ? 18 : 20;

  // It rises fast and swings across late, which bends its path into an arc.
  useLayoutEffect(() => {
    const { land } = useGiftReveal.getState();
    const to = flightTarget();
    const options = { duration: FLIGHT_MS, fill: 'forwards' } as const;
    const across = to && acrossRef.current?.animate([{ transform: 'none' }, { transform: `translateX(${to.x - from.x}px)` }], { ...options, easing: 'cubic-bezier(0.5, 0, 1, 1)' });
    const up = to && upRef.current?.animate([{ transform: 'scale(1.5)' }, { transform: `translateY(${to.y - from.y}px)` }], { ...options, easing: 'cubic-bezier(0, 0, 0.5, 1)' });
    if (!across) {
      land();
      return;
    }
    // Cancelled, as when the account changes mid flight, it never lands.
    across.finished.then(land, () => undefined);
    return () => {
      across.cancel();
      up?.cancel();
    };
  }, [from]);

  return createPortal(
    <span
      ref={acrossRef}
      aria-hidden="true"
      className="pointer-events-none fixed z-modal block"
      style={{ left: from.x - size / 2, top: from.y - size / 2 }}
    >
      <span ref={upRef} className="block">
        <KibbleIcon size={size} />
      </span>
    </span>,
    document.body,
  );
};
