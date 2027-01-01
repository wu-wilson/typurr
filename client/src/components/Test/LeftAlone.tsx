import React, { useEffect, useLayoutEffect, useRef } from 'react';

import { Shelf, ShelfMessage } from './Shelf';
import { Button } from '../common/Button';

import { useBreakpoint } from '../../hooks/useBreakpoint';
import { useNextTestKeys } from '../../hooks/useNextTestKeys';
import { usePlayer } from '../../store/player';

import { isFocusLost } from '../../lib/focus';

import { catName } from '../../constants/cats';
import { IDLE_END_MS } from '../../constants/typing';

interface LeftAloneProps {
  onStartAgain: () => void;
}

export const LeftAlone: React.FC<LeftAloneProps> = ({ onStartAgain }) => {
  const phone = useBreakpoint() === 'phone';
  const name = usePlayer((state) => (state.worn ? catName(state.worn) : undefined));
  const quickRestart = usePlayer((state) => state.settings.quickRestart);
  const headingRef = useRef<HTMLHeadingElement>(null);
  useNextTestKeys(onStartAgain);

  useLayoutEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
    headingRef.current?.scrollIntoView({ block: 'nearest' });
  }, []);

  useEffect(() => {
    if (isFocusLost()) headingRef.current?.focus({ preventScroll: true });
  }, [phone]);

  const titleReadOnFocus = <span aria-live="off">{`You wandered off (${name ? `${name} dozed off` : "the room didn't mind"})`}</span>;

  return (
    <Shelf
      actions={
        <>
          <Button size="lg" className="w-full md:w-auto" onClick={onStartAgain}>
            Start again
          </Button>
          {quickRestart === 'tab' && (
            <span className="flex items-center gap-1.5 text-label [@media(max-width:1023px)]:hidden pointer-coarse:hidden">
              <kbd>tab</kbd> works too
            </span>
          )}
        </>
      }
    >
      <ShelfMessage title={titleReadOnFocus} headingRef={headingRef}>
        No keys for {IDLE_END_MS / 1000} seconds, so this one won't count.
      </ShelfMessage>
    </Shelf>
  );
};
