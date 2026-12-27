import React, { useEffect, useRef } from 'react';

import { totalsLine } from './statsCopy';
import { Button } from '../common/Button';
import { Message } from '../common/Message';

import { usePlayer } from '../../store/player';

import { bestFor } from '../../lib/bests';
import { isFocusLost } from '../../lib/focus';
import { formatSpeed } from '../../lib/format';

import { modePhrase } from '../../constants/typing';

import type { TestKind } from '../../types/test';

interface StatsErrorProps {
  kind: TestKind;
  error: string;
  onRetry: () => void;
}

export const StatsError: React.FC<StatsErrorProps> = ({ kind, error, onRetry }) => {
  const best = usePlayer((state) => bestFor(state.bests, kind));
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isFocusLost()) boxRef.current?.querySelector('button')?.focus();
  }, []);

  return (
    <div ref={boxRef} className="mt-6 flex max-w-[620px] flex-col gap-3.5 md:mt-5">
      <Message
        title={error}
        action={
          <Button variant="secondary" size="sm" onClick={onRetry}>
            Try again
          </Button>
        }
      >
        Every test you've saved is safe. This is just the page.
      </Message>
      {best !== null && (
        <p className="text-pretty text-small text-ink-3">
          Your best at {modePhrase(kind)} is still {formatSpeed(best)} wpm.
        </p>
      )}
    </div>
  );
};

interface TotalsLineProps {
  className?: string;
}

export const TotalsLine: React.FC<TotalsLineProps> = ({ className = '' }) => {
  const testCount = usePlayer((state) => state.testCount);
  const timeTypedMs = usePlayer((state) => state.timeTypedMs);
  return <p className={`text-ui text-ink-3 ${className}`}>{totalsLine(testCount, timeTypedMs)}</p>;
};
