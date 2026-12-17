import React from 'react';

import { formatLength, formatPercent, formatSpeed } from './format';
import { UNSAVED_LINES } from './kibble';
import { LiveRegion } from '../common/LiveRegion';

import { fromAnotherAccount, numbersOf, savedOf } from '../../hooks/useTestResult';
import { usePlayer } from '../../store/player';

import type { TestResult } from '../../hooks/useTestResult';

/**
 * The result in one breath, for a screen reader.
 * @param result - The result, saved or not
 * @param sub - The account signed in now, which hears only the speed and accuracy of another account's result
 * @returns The speed, accuracy, a best and the kibble earned, or why a signed in test didn't save
 */
function summarize(result: TestResult, sub: string | null): string {
  const { input, save } = result;
  const { wpm, accuracy } = numbersOf(result);
  const numbers = `${formatSpeed(wpm)} wpm, ${formatPercent(accuracy)} accuracy.`;
  if (fromAnotherAccount(result, sub)) return numbers;
  const saved = savedOf(result);
  const lines = [numbers];
  if (saved?.record.best) lines.push(`New best at ${formatLength(input)}.`);
  if (saved && saved.earned > 0) lines.push(`+${saved.earned} kibble.`);
  if (result.sub !== null && save.status !== 'saving' && save.status !== 'saved') lines.push(UNSAVED_LINES[save.status].title);
  return lines.join(' ');
}

interface ResultAnnouncerProps {
  result: TestResult | null;
}

/**
 * A polite live region, mounted for the life of the page, that reads each result.
 * @param props - The result showing, if any, read once it has saved or couldn't, so what it earned or why it didn't
 *   save is part of the same sentence
 * @returns The live region
 */
export const ResultAnnouncer: React.FC<ResultAnnouncerProps> = ({ result }) => {
  const sub = usePlayer((state) => state.sub);

  return <LiveRegion className="sr-only">{result && result.save.status !== 'saving' ? summarize(result, sub) : ''}</LiveRegion>;
};
