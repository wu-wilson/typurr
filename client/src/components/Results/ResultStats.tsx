import React from 'react';

import { Percent, ResultStat } from './ResultStat';

import { numbersOf } from '../../hooks/useTestResult';

import { formatMode, formatSpeed } from '../../lib/format';

import type { TestResult } from '../../hooks/useTestResult';

interface ResultStatsProps {
  result: TestResult;
  /** A phone keeps to raw, consistency and time. */
  phone: boolean;
}

/**
 * The results card's facts row, behind a quiet rule: raw, consistency, characters, time and mode.
 * @param props - The result and whether it's a phone
 * @returns The facts, which wrap where a narrow window can't hold a long mode, like words 100 punctuation numbers
 */
export const ResultStats: React.FC<ResultStatsProps> = ({ result, phone }) => {
  const { input } = result;
  // Characters is compact for people who know it and spelled out in its tip for people who don't.
  const charactersTip = (
    <>
      <b>{input.correctChars}</b> correct, <b>{input.incorrectChars}</b> wrong, <b>{input.extraChars}</b> extra, <b>{input.missedChars}</b> missed
    </>
  );

  return (
    <dl className="mt-2.5 flex flex-wrap gap-x-[22px] gap-y-3 border-t border-line-soft pt-3 md:gap-x-11">
      <ResultStat label="raw">{formatSpeed(numbersOf(result).raw)}</ResultStat>
      <ResultStat label="consistency">
        <Percent value={input.consistency} />
      </ResultStat>
      {!phone && (
        <ResultStat label="characters" tip={charactersTip}>
          {`${input.correctChars}/${input.incorrectChars}/${input.extraChars}/${input.missedChars}`}
        </ResultStat>
      )}
      <ResultStat label="time">{`${Math.round(input.durationMs / 1000)}s`}</ResultStat>
      {!phone && <ResultStat label="mode">{formatMode(input)}</ResultStat>}
    </dl>
  );
};
