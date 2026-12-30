import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';

import { useEscape } from '../../hooks/useEscape';

import { holdAppUnder } from '../../lib/focus';

export const REVEAL_SCALE = 4;
const HOP_HEIGHT = 38;
const RISE_FROM_MIDDLE = { usual: 45, tall: 150 };

function cardTop(tall: boolean): string {
  const clearOfHop = `calc(${HOP_HEIGHT * REVEAL_SCALE}px + env(safe-area-inset-top))`;
  return `max(${clearOfHop}, calc(50dvh - ${tall ? RISE_FROM_MIDDLE.tall : RISE_FROM_MIDDLE.usual}px))`;
}

interface RevealShellProps {
  dialogRef: React.RefObject<HTMLDivElement | null>;
  label?: string;
  labelledBy?: string;
  tall?: boolean;
  onPress?: () => void;
  onEscape: () => void;
  announce: string;
  className?: string;
  cardClassName?: string;
  children: React.ReactNode;
}

const onControl = (target: EventTarget): boolean => target instanceof Element && target.closest('button') !== null;

export const RevealShell: React.FC<RevealShellProps> = ({
  dialogRef,
  label,
  labelledBy,
  tall = false,
  onPress,
  onEscape,
  announce,
  className = '',
  cardClassName = '',
  children,
}) => {
  useEffect(() => holdAppUnder(dialogRef.current), [dialogRef]);
  useEscape(onEscape);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const handleTouchMove = (event: TouchEvent): void => {
      const oneFinger = event.touches.length === 1;
      const cardFits = dialog.scrollHeight <= dialog.clientHeight;
      if (oneFinger && cardFits) event.preventDefault();
    };
    dialog.addEventListener('touchmove', handleTouchMove, { passive: false });
    return () => dialog.removeEventListener('touchmove', handleTouchMove);
  }, [dialogRef]);

  const handleClick = (event: React.MouseEvent): void => {
    if (!onControl(event.target)) onPress?.();
  };
  const handleKeyDown = (event: React.KeyboardEvent): void => {
    if (event.key !== ' ' || !onPress || onControl(event.target)) return;
    event.preventDefault();
    onPress();
  };

  return createPortal(
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={label}
      aria-labelledby={labelledBy}
      tabIndex={-1}
      onClick={onPress ? handleClick : undefined}
      onKeyDown={handleKeyDown}
      className={`fixed inset-0 z-modal overflow-y-auto overscroll-contain [scrollbar-gutter:stable_both-edges] scroll-pb-[calc(8px+env(safe-area-inset-bottom))] bg-scrim px-5 pb-[calc(24px+env(safe-area-inset-bottom))] text-ink focus:no-ring ${className}`}
    >
      <div className="mx-auto w-full max-w-[520px]" style={{ paddingTop: cardTop(tall) }}>
        <div className={`relative rounded bg-surface px-[30px] pb-6 pt-[26px] text-center shadow-modal max-md:px-5 ${cardClassName}`}>{children}</div>
      </div>
      <p aria-live="polite" className="sr-only">
        {announce}
      </p>
    </div>,
    document.body,
  );
};
