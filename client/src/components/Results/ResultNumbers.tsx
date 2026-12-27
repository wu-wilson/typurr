import React from 'react';

import { Percent, ResultStat } from './ResultStat';

import { numbersOf } from '../../hooks/useTestResult';

import { formatSpeed } from '../../lib/format';

import { modePhrase } from '../../constants/typing';

import type { TestResult } from '../../hooks/useTestResult';

const WPM_TIP = (
  <>
    <b>Whiskers per minute</b> (words per minute, really). Every 5 characters you type correctly count as one word.
  </>
);

const FIGURE = 'mt-1 text-result max-md:text-[52px]';

interface ResultNumbersProps {
  result: TestResult;
  best: boolean;
}

export const ResultNumbers: React.FC<ResultNumbersProps> = ({ result, best }) => {
  const { wpm, accuracy } = numbersOf(result);
  const likelyBest = result.save.status === 'saving' && result.save.likely.record.best;

  return (
    <div className="flex flex-col md:flex-row md:items-end md:gap-6">
      <dl className="flex flex-wrap items-end gap-x-6 gap-y-2 md:gap-x-10">
        <ResultStat label="wpm" tip={WPM_TIP} valueClassName={`${FIGURE} text-ink`}>
          {formatSpeed(wpm)}
        </ResultStat>
        <ResultStat label="accuracy" valueClassName={`${FIGURE} text-ink-4`}>
          <Percent value={accuracy} large />
        </ResultStat>
      </dl>
      {(best || likelyBest) && (
        <p className={`mt-2.5 text-balance text-ui font-medium text-acc-t md:mb-2.5 md:mt-0 md:flex-1 md:text-right ${best ? '' : 'invisible'}`}>
          New best at {modePhrase(result.input)}
        </p>
      )}
    </div>
  );
};
