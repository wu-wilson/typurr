import React from 'react';

import { modePhrase } from '../../lib/format';

import type { TestResult } from '../../hooks/useTestResult';

interface NewBestProps {
  result: TestResult;
  best: boolean;
  className?: string;
}

export const NewBest: React.FC<NewBestProps> = ({ result, best, className = '' }) => {
  const likelyBest = result.save.status === 'saving' && result.save.likely.record.best;
  if (!best && !likelyBest) return null;

  return <p className={`text-balance text-ui font-medium text-acc-t ${best ? '' : 'invisible'} ${className}`}>New best at {modePhrase(result.input)}</p>;
};
