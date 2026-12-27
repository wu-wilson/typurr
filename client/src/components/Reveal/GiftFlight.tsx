import React, { useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

import { KibbleIcon } from '../common/Kibble';
import { HEADER_KIBBLE_SIZE } from '../common/KibbleSlot';

import { useBreakpoint } from '../../hooks/useBreakpoint';
import { flightTarget, useGiftReveal } from '../../hooks/useGiftReveal';

import type { ScreenPoint } from '../../lib/geometry';

const FLIGHT_MS = 500;

interface GiftFlightProps {
  from: ScreenPoint;
}

export const GiftFlight: React.FC<GiftFlightProps> = ({ from }) => {
  const acrossRef = useRef<HTMLSpanElement>(null);
  const upRef = useRef<HTMLSpanElement>(null);
  const headerSize = useBreakpoint() === 'phone' ? HEADER_KIBBLE_SIZE.phone : HEADER_KIBBLE_SIZE.desktop;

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
      style={{ left: from.x - headerSize / 2, top: from.y - headerSize / 2 }}
    >
      <span ref={upRef} className="block">
        <KibbleIcon size={headerSize} />
      </span>
    </span>,
    document.body,
  );
};
