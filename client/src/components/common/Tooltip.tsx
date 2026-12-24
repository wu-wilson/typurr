import React, { cloneElement, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';

import { useEscape } from '../../hooks/useEscape';

import { roomOver } from '../../lib/geometry';

interface TooltipProps {
  /** The tip: a few short lines, with the key words bold. */
  tip: React.ReactNode;
  /** The one focusable element the tip explains. */
  children: React.ReactElement<React.HTMLAttributes<HTMLElement>>;
}

/**
 * A short tip at its trigger's start, opened by hover, keyboard focus or a tap, and closed by Esc or a tap elsewhere.
 * @param props - The tip and its trigger
 * @returns The trigger with its tip above it, or below it where the header leaves no room above
 */
export const Tooltip: React.FC<TooltipProps> = ({ tip, children }) => {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [below, setBelow] = useState(false);
  const tipRef = useRef<HTMLSpanElement>(null);
  // Whether the last press was a tap, read in the click that follows it.
  const touch = useRef(false);
  useEscape(() => setOpen(false), open);

  // It opens above, and moves below before paint where a scroll has brought its trigger up to the sticky header.
  useLayoutEffect(() => {
    if (!open || !tipRef.current) return;
    setBelow(roomOver(tipRef.current) < 0);
    return () => setBelow(false);
  }, [open]);

  // A tapped tip stays until a tap lands somewhere else.
  useEffect(() => {
    if (!open || !touch.current) return;
    const close = (): void => setOpen(false);
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [open]);

  const handlePointerDown = (event: React.PointerEvent): void => {
    touch.current = event.pointerType !== 'mouse';
    // A tap on the trigger toggles the tip itself, so it mustn't also count as a tap elsewhere.
    if (touch.current && open) event.stopPropagation();
  };

  return (
    <span
      className="relative inline-flex"
      onPointerDown={handlePointerDown}
      onPointerEnter={(event) => event.pointerType === 'mouse' && setOpen(true)}
      onPointerLeave={(event) => event.pointerType === 'mouse' && setOpen(false)}
      onClick={() => touch.current && setOpen((was) => !was)}
      // Only keyboard focus opens it. A tap's focus leaves it to the click, and a mouse click's, which the browser gives
      // back as its tab comes back, opens nothing with the pointer elsewhere.
      onFocus={(event) => event.target.matches(':focus-visible') && setOpen(true)}
      onBlur={() => setOpen(false)}
    >
      {cloneElement(children, { 'aria-describedby': id })}
      <span
        ref={tipRef}
        id={id}
        role="tooltip"
        hidden={!open}
        // No wider than a phone's column, or it would run off a window under 320px. The gap to its trigger counts as the
        // tip's, so a mouse that crosses it onto the tip keeps it open.
        className={`tip left-0 w-max max-w-[min(280px,calc(100vw-40px))] before:absolute before:inset-x-0 before:h-2 [&_b]:font-medium ${below ? 'top-[calc(100%+8px)] before:bottom-full' : 'bottom-[calc(100%+8px)] before:top-full'}`}
      >
        {tip}
      </span>
    </span>
  );
};
