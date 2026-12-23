import React, { useEffect, useLayoutEffect, useRef } from 'react';

import { Shelf, ShelfMessage } from './Shelf';
import { Button } from '../common/Button';

import { useBreakpoint } from '../../hooks/useBreakpoint';
import { usePlayer } from '../../store/player';

import { isFocusLost } from '../../lib/focus';

import { catName } from '../../constants/cats';

interface LeftAloneProps {
  /** Starts a fresh test. */
  onStartAgain: () => void;
}

/**
 * What a test left 10 seconds without a key says on the shelf, over the dimmed words.
 * @param props - What Start again does, which Tab also does with Quick restart on
 * @returns The message on the shelf, which takes focus and comes into view as it appears
 */
export const LeftAlone: React.FC<LeftAloneProps> = ({ onStartAgain }) => {
  const phone = useBreakpoint() === 'phone';
  const name = usePlayer((state) => (state.worn ? catName(state.worn) : undefined));
  const quickRestart = usePlayer((state) => state.settings.quickRestart);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useLayoutEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
    headingRef.current?.scrollIntoView({ block: 'nearest' });
  }, []);

  // A window crossing 768px swaps Start again for the other layout's, so focus on it comes back to the message.
  useEffect(() => {
    if (isFocusLost()) headingRef.current?.focus({ preventScroll: true });
  }, [phone]);

  // Tab's hint joins Start again from 1024px up. Narrower, beside the napping cat, it would push the heading onto a
  // second line and move the words, and the hints under the card already name tab.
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
      {/* A screen reader reads the heading as it takes focus, so the shelf's live region reads only the rest. */}
      <ShelfMessage
        title={<span aria-live="off">{`You wandered off (${name ? `${name} dozed off` : "the room didn't mind"})`}</span>}
        headingRef={headingRef}
      >
        No keys for 10 seconds, so this one won't count.
      </ShelfMessage>
    </Shelf>
  );
};
