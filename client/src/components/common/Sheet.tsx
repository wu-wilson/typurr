import React, { useLayoutEffect } from 'react';
import { createPortal } from 'react-dom';

import { useEscape } from '../../hooks/useEscape';
import { holdAppUnder } from '../../hooks/useModal';
import { useSheetDrag } from '../../hooks/useSheetDrag';

const STRETCH_FILL = 'after:absolute after:inset-x-0 after:top-full after:h-10 after:bg-surface';
const ROOM_FOR_LAST_TAP = '-mb-1 pb-1';

interface SheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  bare?: boolean;
  children: React.ReactNode;
}

export const Sheet: React.FC<SheetProps> = ({ open, onClose, title, bare = false, children }) => {
  const { sheetRef, scrimRef, listRef } = useSheetDrag(open, onClose);
  useEscape(onClose, open);

  useLayoutEffect(() => {
    if (!open) return;
    return holdAppUnder(sheetRef.current);
  }, [open]);

  if (!open) return null;
  return createPortal(
    <>
      <div ref={scrimRef} className="fixed inset-0 z-scrim touch-pinch-zoom bg-scrim-phone" onClick={onClose} aria-hidden="true" />
      <div
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className={`fixed inset-x-0 bottom-0 z-sheet flex max-h-[90dvh] touch-pinch-zoom select-none flex-col rounded-t bg-surface pb-[calc(24px+env(safe-area-inset-bottom))] pl-[calc(12px+env(safe-area-inset-left))] pr-[calc(12px+env(safe-area-inset-right))] pt-2 shadow-modal ${STRETCH_FILL} focus:no-ring`}
      >
        <span className="mx-auto mb-3 mt-1 block h-1 w-9 flex-none rounded-2xs bg-line-strong" aria-hidden="true" />
        <div className={`flex flex-none items-center justify-between gap-3 px-1.5 pb-2.5 ${bare ? 'not-focus-within:sr-only' : ''}`}>
          <h2 className="min-w-0 text-[16px] font-medium">{title}</h2>
          <button type="button" onMouseDown={(event) => event.preventDefault()} onClick={onClose} className="lnk tap relative min-h-11 text-[15px]">
            Done
          </button>
        </div>
        <div ref={listRef} className={`overflow-y-auto overscroll-contain ${ROOM_FOR_LAST_TAP}`}>
          {children}
        </div>
      </div>
    </>,
    document.body,
  );
};
