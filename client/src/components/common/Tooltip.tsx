import React, { cloneElement, useEffect, useId, useRef, useState } from 'react';

import { useEscape } from '../../hooks/useEscape';

interface TooltipProps {
  /** The tip: a few short lines, with the key words bold. */
  tip: React.ReactNode;
  /** The one focusable element the tip explains. */
  children: React.ReactElement<React.HTMLAttributes<HTMLElement>>;
}

/**
 * A short tip above its trigger's start, opened by hover, focus or a tap, and closed by Esc or a tap elsewhere.
 * @param props - The tip and its trigger
 * @returns The trigger with its tip
 */
export const Tooltip: React.FC<TooltipProps> = ({ tip, children }) => {
  const id = useId();
  const [open, setOpen] = useState(false);
  // Whether the last press was a tap, read in the focus and click that follow it.
  const touch = useRef(false);
  useEscape(() => setOpen(false), open);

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
      // Keyboard focus opens it even after a tap, as on a touch laptop. A tap's own focus leaves it to the click.
      onFocus={(event) => (!touch.current || event.target.matches(':focus-visible')) && setOpen(true)}
      onBlur={() => setOpen(false)}
    >
      {cloneElement(children, { 'aria-describedby': id })}
      <span
        id={id}
        role="tooltip"
        hidden={!open}
        className="absolute bottom-[calc(100%+8px)] left-0 z-tip w-max max-w-[280px] rounded bg-ink px-2.5 py-2 text-caption text-white shadow-pop [&_b]:font-medium"
      >
        {tip}
      </span>
    </span>
  );
};
