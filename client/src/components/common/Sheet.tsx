import React, { useEffect, useLayoutEffect } from 'react';
import { createPortal } from 'react-dom';

import { useEscape } from '../../hooks/useEscape';
import { holdAppInert } from '../../hooks/useModal';
import { useSheetDrag } from '../../hooks/useSheetDrag';

import { focusMain, isFocusLost } from '../../lib/focus';

interface SheetProps {
  open: boolean;
  onClose: () => void;
  /** Its heading, like Test, which also names it for screen readers. */
  title: string;
  /** Leaves out the head row with the title and Done, as the account menu does, whose own head says whose it is. */
  bare?: boolean;
  children: React.ReactNode;
}

/**
 * A phone's picker or menu: a sheet up from the bottom over a dim scrim, closed by a drag, the scrim, Done or Esc.
 * @param props - Whether it's open, the close handler, its heading, whether the head row shows, and its content
 * @returns The sheet with its grab bar and head row while open, or nothing
 */
export const Sheet: React.FC<SheetProps> = ({ open, onClose, title, bare = false, children }) => {
  const { sheetRef, scrimRef, listRef } = useSheetDrag(open, onClose);
  useEscape(onClose, open);

  // The page under the scrim is inert while it's open, so neither Tab nor a screen reader wanders behind it. Before its
  // content's own effects, so it notes what opened it, and a list that takes focus as it opens keeps it. Closed, focus
  // goes back to what opened it, or to `main` when that has gone, as a guest's Sign in has once they're in.
  useLayoutEffect(() => {
    if (!open) return;
    const before = document.activeElement;
    const release = holdAppInert();
    sheetRef.current?.focus({ preventScroll: true });
    return () => {
      release();
      if (before instanceof HTMLElement && before.isConnected) before.focus({ preventScroll: true });
      if (isFocusLost()) focusMain();
    };
  }, [open]);

  // A mouse's wheel over the sheet or the scrim never scrolls the page under them, only a list with room to scroll,
  // whose ends hold it. Ctrl and the wheel still zoom.
  useEffect(() => {
    const list = listRef.current;
    if (!open || !list) return;
    const handleWheel = (event: WheelEvent): void => {
      const scrolls = event.target instanceof Node && list.contains(event.target) && list.scrollHeight > list.clientHeight;
      if (!scrolls && !event.ctrlKey) event.preventDefault();
    };
    const listening = new AbortController();
    const options = { passive: false, signal: listening.signal };
    for (const layer of [sheetRef.current, scrimRef.current]) layer?.addEventListener('wheel', handleWheel, options);
    return () => listening.abort();
  }, [open]);

  if (!open) return null;
  // A drag on the scrim or the sheet never scrolls the page under them or selects text, and only a list longer than the
  // sheet scrolls.
  // A strip of the sheet's white runs on below it, filling what a pull up uncovers (STRETCH in `useSheetDrag`).
  return createPortal(
    <>
      <div ref={scrimRef} className="fixed inset-0 z-scrim touch-none bg-scrim-phone" onClick={onClose} aria-hidden="true" />
      <div
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className="fixed inset-x-0 bottom-0 z-sheet flex max-h-[90dvh] touch-none select-none flex-col rounded-t bg-surface pb-[calc(24px+env(safe-area-inset-bottom))] pl-[calc(12px+env(safe-area-inset-left))] pr-[calc(12px+env(safe-area-inset-right))] pt-2 shadow-modal after:absolute after:inset-x-0 after:top-full after:h-10 after:bg-surface focus:outline-none"
      >
        <span className="mx-auto mb-3 mt-1 block h-1 w-9 flex-none rounded-2xs bg-line-strong" aria-hidden="true" />
        {!bare && (
          <div className="flex flex-none items-center justify-between gap-3 px-1.5 pb-2.5">
            <h2 className="min-w-0 truncate text-[16px] font-medium">{title}</h2>
            <button type="button" onClick={onClose} className="lnk tap relative min-h-11 text-[15px]">
              Done
            </button>
          </div>
        )}
        <div ref={listRef} className="overflow-y-auto overscroll-contain">{children}</div>
      </div>
    </>,
    document.body,
  );
};
