import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';

import { useEscape } from '../../hooks/useEscape';
import { useModal } from '../../hooks/useModal';

/** The scale of what stands on a reveal's card, at every width: the box, the cat out of it, or the worn cat. */
export const REVEAL_SCALE = 4;

interface RevealShellProps {
  /** The dialog, which takes focus as it opens and gives it back as it closes. */
  dialogRef: React.RefObject<HTMLDivElement | null>;
  /** Names the dialog while it has no heading to name it. */
  label?: string;
  /** The heading's id, which names the dialog once there is one. */
  labelledBy?: string;
  /** A tall card, like a gift's with its stage, which sits higher so it fits a short window under the cat on its edge. */
  tall?: boolean;
  /** What a click or a tap anywhere but a button, or space there, does, like skipping to a box's cat or past a gift's beats. */
  onPress?: () => void;
  onEscape: () => void;
  /** Said aloud as it changes, like who came out of the box. */
  announce: string;
  /** Classes for the scrim, like the gift's fade. */
  className?: string;
  /** Classes for the card, like the gift's rise. */
  cardClassName?: string;
  children: React.ReactNode;
}

/**
 * Whether a key or a click landed on a control, which handles its own.
 * @param target - Where it landed
 * @returns True for a button or a link, or anything inside one
 */
const onControl = (target: EventTarget): boolean => target instanceof Element && target.closest('button, a') !== null;

/**
 * A reveal's frame, and the only kind of modal: a card over a scrim that covers the whole window, in a portal.
 * @param props - The dialog's ref and name, where the card sits, what a press and Esc do, what's said, classes and the
 *   card's contents
 * @returns The dialog, with the app inert under it and focus inside until it closes
 */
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
  useModal(dialogRef);
  useEscape(onEscape);

  // iOS Safari lets a finger scroll even a page held still while its toolbars are hidden, so a card that fits the window
  // takes the drag itself. Two fingers still zoom.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const handleTouchMove = (event: TouchEvent): void => {
      if (event.touches.length === 1 && dialog.scrollHeight <= dialog.clientHeight) event.preventDefault();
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
    // A scroll to a button or a line stops 8px short of the window's end, or of the home indicator on an iPhone held
    // sideways, so a focus ring shows whole. A classic scrollbar has its room on both sides from the start, so the card
    // never moves sideways as it grows past a short window.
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
      {/* The card's top holds still as what's on it comes in, so it grows downward, with room over it for the 4x cat or
          box on its edge. It sits 45px above the window's middle, or 150px for a tall card. */}
      <div
        className={
          tall
            ? 'mx-auto w-full max-w-[520px] pt-[max(calc(136px+env(safe-area-inset-top)),calc(50dvh-150px))]'
            : 'mx-auto w-full max-w-[520px] pt-[max(calc(150px+env(safe-area-inset-top)),calc(50dvh-45px))]'
        }
      >
        <div className={`relative rounded bg-surface px-[30px] pb-6 pt-[26px] text-center shadow-modal max-md:px-5 ${cardClassName}`}>{children}</div>
      </div>
      <p aria-live="polite" className="sr-only">
        {announce}
      </p>
    </div>,
    document.body,
  );
};
