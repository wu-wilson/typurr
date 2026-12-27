import React, { cloneElement, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';

import { useEscape } from '../../hooks/useEscape';

import { roomOver } from '../../lib/geometry';

const HOVER_BRIDGE = 'before:absolute before:inset-x-0 before:h-2';

interface TooltipProps {
  tip: React.ReactNode;
  children: React.ReactElement<React.HTMLAttributes<HTMLElement>>;
}

export const Tooltip: React.FC<TooltipProps> = ({ tip, children }) => {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [below, setBelow] = useState(false);
  const tipRef = useRef<HTMLSpanElement>(null);
  const tapped = useRef(false);
  useEscape(() => setOpen(false), open);

  useLayoutEffect(() => {
    if (!open || !tipRef.current) return;
    setBelow(roomOver(tipRef.current) < 0);
    return () => setBelow(false);
  }, [open]);

  useEffect(() => {
    if (!open || !tapped.current) return;
    const close = (): void => setOpen(false);
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [open]);

  const handlePointerDown = (event: React.PointerEvent): void => {
    tapped.current = event.pointerType !== 'mouse';
    if (tapped.current && open) event.stopPropagation();
  };

  return (
    <span
      className="relative inline-flex"
      onPointerDown={handlePointerDown}
      onPointerEnter={(event) => event.pointerType === 'mouse' && setOpen(true)}
      onPointerLeave={(event) => event.pointerType === 'mouse' && setOpen(false)}
      onClick={() => tapped.current && setOpen((was) => !was)}
      onFocus={(event) => event.target.matches(':focus-visible') && setOpen(true)}
      onBlur={() => setOpen(false)}
    >
      {cloneElement(children, { 'aria-describedby': id })}
      <span
        ref={tipRef}
        id={id}
        role="tooltip"
        hidden={!open}
        className={`tip left-0 w-max max-w-[min(280px,calc(100vw-40px))] ${HOVER_BRIDGE} [&_b]:font-medium ${below ? 'top-[calc(100%+8px)] before:bottom-full' : 'bottom-[calc(100%+8px)] before:top-full'}`}
      >
        {tip}
      </span>
    </span>
  );
};
