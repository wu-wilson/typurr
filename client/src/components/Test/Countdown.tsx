import React from 'react';

import { useTestClock } from '../../hooks/useTestClock';
import { usePlayer } from '../../store/player';

import type { Run } from './run';

interface CountdownProps {
  run: Run;
  running: boolean;
}

/**
 * What a test under way shows at the words card header's end, per Settings.
 * @param props - The test and whether it's running, as its clock stands still while paused
 * @returns The live speed, then the seconds left (or a words test's words typed of its count) or a bar along the
 *   header's foot
 */
export const Countdown: React.FC<CountdownProps> = ({ run, running }) => {
  const timeLeft = usePlayer((state) => state.settings.timeLeft);
  const liveSpeed = usePlayer((state) => state.settings.liveSpeed);
  // Only this redraws with each tick, a words test's count included, and it ticks only while it shows something.
  const { left, wpm } = useTestClock(run, running && (liveSpeed || timeLeft !== 'off'), liveSpeed);
  const { length, mode } = run.kind;
  // A words test's count keeps room for the most it shows, like 99/100, so gaining a digit never moves the live speed.
  const minWidth = mode === 'words' ? `${`${length - 1}/${length}`.length}ch` : undefined;

  return (
    <>
      {wpm !== null && <span className="mr-3 font-mono text-timer text-ink-3">{wpm}</span>}
      {timeLeft === 'number' && (
        <span className="min-w-7 text-right font-mono text-timer text-acc-t" style={{ minWidth }}>
          {mode === 'time' ? left : `${length - left}/${length}`}
        </span>
      )}
      {timeLeft === 'bar' && (
        <span aria-hidden="true" className="absolute inset-x-0 -bottom-px block h-0.5">
          <span className="block h-full bg-acc" style={{ width: `${(left / length) * 100}%` }} />
        </span>
      )}
    </>
  );
};
