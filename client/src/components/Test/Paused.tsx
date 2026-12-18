import React from 'react';

import { Key } from './Key';
import { Shelf, ShelfMessage } from './Shelf';

import { useBreakpoint } from '../../hooks/useBreakpoint';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { useTestClock } from '../../hooks/useTestClock';
import { usePlayer } from '../../store/player';

import type { Run } from './run';

interface PausedProps {
  run: Run;
  /** Starts a fresh test. */
  onStartOver: () => void;
}

/**
 * What a paused test says on the shelf: where it stopped and how to carry on.
 * @param props - The test and what Start over does
 * @returns The message on the shelf
 */
export const Paused: React.FC<PausedProps> = ({ run, onStartOver }) => {
  const phone = useBreakpoint() === 'phone';
  const touch = useMediaQuery('(pointer: coarse)');
  const quickRestart = usePlayer((state) => state.settings.quickRestart);
  const { left } = useTestClock(run, false, false);
  const { kind } = run;
  const at = kind.mode === 'time' ? String(left) : `word ${run.engine.session.typed.length} of ${kind.length}`;
  // A touch screen has no keys to type with, so it says to tap. With keys and Quick restart on, Tab starts over, and
  // otherwise desktop's layout offers Start over, as on a tablet. A phone's layout keeps restart right in the card.
  let step: React.ReactNode = null;
  if (!phone && !touch && quickRestart === 'tab') {
    step = (
      <span className="flex items-center gap-1.5 text-label">
        <Key>tab</Key> start over
      </span>
    );
  } else if (!phone) {
    step = (
      <button type="button" onClick={onStartOver} className="lnk tap relative text-ui">
        Start over
      </button>
    );
  }

  return (
    <Shelf actions={step}>
      <ShelfMessage title={`Paused at ${at}`}>{touch ? 'Tap the words to pick up where you left off.' : 'Click the words or type to keep going.'}</ShelfMessage>
    </Shelf>
  );
};
