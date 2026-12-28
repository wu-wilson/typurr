import React from 'react';

import { PRACTICE_LINE, UNSAVED_LINES, unsavedReason } from './kibble';
import { LiveRegion } from '../common/LiveRegion';

import { fromAnotherAccount, numbersOf, savedOf } from '../../hooks/useTestResult';
import { usePlayer } from '../../store/player';

import { formatPercent, formatSpeed } from '../../lib/format';

import { modePhrase } from '../../constants/typing';

import type { TestResult } from '../../hooks/useTestResult';

function summarize(result: TestResult, sub: string | null): string {
  const { input, save } = result;
  const { wpm, accuracy } = numbersOf(result);
  const numbers = `${formatSpeed(wpm)} wpm, ${formatPercent(accuracy)} accuracy.`;
  if (save.status === 'practice') return `${numbers} ${PRACTICE_LINE}`;
  if (fromAnotherAccount(result, sub)) return numbers;
  const saved = savedOf(result);
  const lines = [numbers];
  if (saved?.record.best) lines.push(`New best at ${modePhrase(input)}.`);
  if (saved && saved.earned > 0) lines.push(`+${saved.earned} kibble.`);
  if (result.sub !== null && save.status !== 'saving' && save.status !== 'saved') lines.push(UNSAVED_LINES[unsavedReason(save.status, sub !== null)].title);
  return lines.join(' ');
}

interface ResultAnnouncerProps {
  result: TestResult | null;
}

export const ResultAnnouncer: React.FC<ResultAnnouncerProps> = ({ result }) => {
  const sub = usePlayer((state) => state.sub);
  const save = result?.save;
  const settling = save?.status === 'saving' || (save?.status === 'failed' && save.retrying);

  return <LiveRegion className="sr-only">{result && !settling ? summarize(result, sub) : ''}</LiveRegion>;
};
