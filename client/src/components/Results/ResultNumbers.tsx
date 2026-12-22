import React from 'react';

import { formatSpeed } from './format';
import { Percent, ResultStat } from './ResultStat';

import { numbersOf } from '../../hooks/useTestResult';

import { formatLength } from '../../constants/typing';

import type { TestResult } from '../../hooks/useTestResult';

/** The wpm label's tip, the one place the pun shows, where it never gets in the way. */
const WPM_TIP = (
  <>
    <b>Whiskers per minute</b> (words per minute, really). Every 5 characters you type correctly count as one word.
  </>
);

/** The result figures' size: 64px from desktop up and 52px on a phone, light, set tight. */
const FIGURE = 'mt-1 text-result max-md:text-[52px]';

interface ResultNumbersProps {
  result: TestResult;
  /** A new best in its combination, unless another account has signed in since. */
  best: boolean;
}

/**
 * The results card's top row: wpm and accuracy, then New best when this test beat an earlier one in its combination.
 * @param props - The result and whether it's a best, which a first test in its combination sets quietly
 * @returns The figures, with New best at the row's end, or under them on a phone
 */
export const ResultNumbers: React.FC<ResultNumbersProps> = ({ result, best }) => {
  const { wpm, accuracy } = numbersOf(result);

  return (
    <div className="flex flex-col md:flex-row md:items-end">
      <dl className="flex items-end gap-6 md:gap-10">
        <ResultStat label="wpm" tip={WPM_TIP} valueClassName={`${FIGURE} text-ink`}>
          {formatSpeed(wpm)}
        </ResultStat>
        <ResultStat label="accuracy" valueClassName={`${FIGURE} text-ink-4`}>
          <Percent value={accuracy} large />
        </ResultStat>
      </dl>
      {best && <p className="mt-2.5 text-ui font-medium text-acc-t md:mb-2.5 md:ml-auto md:mt-0">New best at {formatLength(result.input)}</p>}
    </div>
  );
};
