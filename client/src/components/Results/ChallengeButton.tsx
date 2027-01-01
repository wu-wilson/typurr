import React, { useId, useLayoutEffect, useRef, useState } from 'react';

import { ChallengePanel } from './ChallengePanel';
import { Button } from '../common/Button';
import { Sheet } from '../common/Sheet';

import { useEscape } from '../../hooks/useEscape';
import { useFocusOutside } from '../../hooks/useFocusOutside';
import { usePressOutside } from '../../hooks/usePressOutside';
import { usePlayer } from '../../store/player';

import { isFocusLost } from '../../lib/focus';

import type { TestResult } from '../../hooks/useTestResult';

const LABEL = 'Challenge a friend';

interface ChallengePopoverProps {
  id: string;
  buttonRef: React.RefObject<HTMLButtonElement | null>;
  onClose: () => void;
  children: React.ReactNode;
}

const ChallengePopover: React.FC<ChallengePopoverProps> = ({ id, buttonRef, onClose, children }) => {
  const popoverRef = useRef<HTMLDivElement>(null);
  const inside = (target: Element): boolean | undefined => popoverRef.current?.contains(target) || buttonRef.current?.contains(target);
  useEscape(onClose);
  usePressOutside(onClose, inside);
  useFocusOutside(onClose, inside);

  useLayoutEffect(() => {
    const popover = popoverRef.current;
    popover?.focus({ preventScroll: true });
    popover?.scrollIntoView({ block: 'nearest' });
    return () => {
      if (isFocusLost() || popover?.contains(document.activeElement)) buttonRef.current?.focus({ preventScroll: true });
    };
  }, [buttonRef]);

  return (
    <div
      ref={popoverRef}
      id={id}
      role="dialog"
      aria-label={LABEL}
      tabIndex={-1}
      className="absolute bottom-[calc(100%+6px)] right-0 z-dropdown w-[320px] rounded bg-surface p-4 shadow-menu focus:no-ring"
    >
      <h3 className="mb-0.5 text-message">{LABEL}</h3>
      {children}
    </div>
  );
};

interface ChallengeButtonProps {
  result: TestResult;
  phone: boolean;
}

export const ChallengeButton: React.FC<ChallengeButtonProps> = ({ result, phone }) => {
  const mine = usePlayer((state) => state.sub !== null && state.sub === result.sub);
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const id = useId();
  const { status } = result.save;
  const unsaved = mine && status === 'failed';
  const offered = mine && (status === 'saving' || status === 'saved');
  if (open && !offered) setOpen(false);
  if (!offered && !unsaved) return null;

  const close = (): void => setOpen(false);
  const panel = open && <ChallengePanel result={result} />;

  if (phone) {
    return (
      <>
        <button
          type="button"
          aria-haspopup="dialog"
          aria-disabled={unsaved}
          onClick={unsaved ? undefined : () => setOpen(true)}
          className={`min-h-11 ${unsaved ? 'font-medium text-ink-3' : 'lnk'}`}
        >
          {LABEL}
        </button>
        <Sheet open={open} onClose={close} title={LABEL}>
          {panel}
        </Sheet>
      </>
    );
  }
  return (
    <div className="relative">
      <Button
        ref={buttonRef}
        variant="secondary"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        aria-disabled={unsaved}
        onClick={() => setOpen(!open)}
      >
        {LABEL}
      </Button>
      {open && (
        <ChallengePopover id={id} buttonRef={buttonRef} onClose={close}>
          {panel}
        </ChallengePopover>
      )}
    </div>
  );
};
