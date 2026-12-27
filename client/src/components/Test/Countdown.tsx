import React from 'react';

import { useTestClock } from '../../hooks/useTestClock';
import { usePlayer } from '../../store/player';

import type { Run } from './run';

interface CountdownProps {
  run: Run;
  running: boolean;
}

export const Countdown: React.FC<CountdownProps> = ({ run, running }) => {
  const timeLeft = usePlayer((state) => state.settings.timeLeft);
  const liveSpeed = usePlayer((state) => state.settings.liveSpeed);
  const showing = liveSpeed || timeLeft !== 'off';
  const { left, wpm } = useTestClock(run, running && showing, liveSpeed);
  const { length, mode } = run.kind;
  const widestCount = `${length - 1}/${length}`;
  const minWidth = mode === 'words' ? `${widestCount.length}ch` : undefined;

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
