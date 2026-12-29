import React, { useEffect, useLayoutEffect, useRef } from 'react';

import { useEscape } from '../../hooks/useEscape';

import { isFocusLost } from '../../lib/focus';

export function useOpened(id: string, onClose: () => void): React.RefObject<HTMLElement | null> {
  const ref = useRef<HTMLElement>(null);
  useEscape(onClose);

  useEffect(() => {
    if (isFocusLost() || document.activeElement?.closest('main')) ref.current?.focus({ preventScroll: true });
  }, []);

  useLayoutEffect(() => {
    ref.current?.scrollTo(0, 0);
    requestAnimationFrame(() => ref.current?.firstElementChild?.scrollIntoView({ block: 'nearest' }));
  }, [id]);

  return ref;
}

interface PanelFrameProps {
  id: string;
  label: string;
  onClose: () => void;
  children: React.ReactNode;
}

export const PanelFrame: React.FC<PanelFrameProps> = ({ id, label, onClose, children }) => (
  <aside ref={useOpened(id, onClose)} aria-label={label} tabIndex={-1} className="sticky top-[calc(var(--header-h)+17px+env(safe-area-inset-top))] mb-3 flex max-h-[calc(100dvh-var(--header-h)-29px-env(safe-area-inset-top)-env(safe-area-inset-bottom))] flex-col overflow-y-auto rounded border border-line bg-surface shadow-card focus:no-ring">
    {children}
  </aside>
);
