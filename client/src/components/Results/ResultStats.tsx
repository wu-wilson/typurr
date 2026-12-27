import React from 'react';

import { Percent, ResultStat } from './ResultStat';

import { numbersOf } from '../../hooks/useTestResult';

import { formatMode, formatSpeed } from '../../lib/format';

import type { TestResult } from '../../hooks/useTestResult';

interface ResultStatsProps {
  result: TestResult;
  phone: boolean;
}

export const ResultStats: React.FC<ResultStatsProps> = ({ result, phone }) => {
  const { input } = result;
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
