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
  /** Why they didn't load, in the player's words. */
  error: string;
  onRetry: () => void;
}

/**
 * Stats that didn't load: why, what's safe and one Try again, then the best the account already gave.
 * @param props - The combination asked for, why it didn't load and the retry
 * @returns The error, which the page keeps in a live region that's always there, so it's announced as it appears
 */
export const StatsError: React.FC<StatsErrorProps> = ({ kind, error, onRetry }) => {
  const best = usePlayer((state) => bestFor(state.bests, kind));
  const boxRef = useRef<HTMLDivElement>(null);

  // The filters, cards and chart step aside rather than show zeros that look like lost progress, so focus that went
  // with them moves to Try again.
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

/**
 * Every test in every mode and the time spent typing, like 342 tests, 6 hours 12 minutes typing.
 * @param props - Classes for where it sits: beside the title from desktop up, and at the page's foot on a phone, whose
 *   top bar holds the title
 * @returns The totals line
 */
export const TotalsLine: React.FC<TotalsLineProps> = ({ className = '' }) => {
  const testCount = usePlayer((state) => state.testCount);
  const timeTypedMs = usePlayer((state) => state.timeTypedMs);
  return <p className={`text-ui text-ink-3 ${className}`}>{totalsLine(testCount, timeTypedMs)}</p>;
};
