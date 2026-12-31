import { wholeSpeeds } from '../Test/speed';

import { fromAnotherAccount, numbersOf, waitsForSignIn } from '../../hooks/useTestResult';

import type { TestResult } from '../../hooks/useTestResult';
import type { DoneChallenge } from '../../types/challenge';

export type AnswerNote = 'signIn' | 'refused' | 'taken' | 'expired' | 'unsent' | 'earlier';

export interface Outcome {
  challenge: DoneChallenge;
  note: AnswerNote | null;
}

export function outcomeOf(result: TestResult, sub: string | null): Outcome | null {
  const { challenge, points, save } = result;
  if (!challenge) return null;
  const { id, kind, them } = challenge;
  const { wpm, accuracy } = numbersOf(result);
  const you = { name: null, catId: null, wpm: Math.round(wpm), accuracy, speeds: wholeSpeeds(points) };
  const typed: DoneChallenge = { status: 'done', id, kind, you, them, wins: null };
  if (result.sub === null) return { challenge: typed, note: waitsForSignIn(result) ? 'signIn' : 'refused' };
  const sent = save.status === 'saved' && !fromAnotherAccount(result, sub);
  if (!sent) return { challenge: typed, note: null };
  const answer = save.challenge;
  if (answer?.status === 'taken' || answer?.status === 'expired') return { challenge: typed, note: answer.status };
  if (answer?.status !== 'done') return { challenge: typed, note: 'unsent' };
  const answeredBefore = answer.you.wpm !== you.wpm || answer.you.accuracy !== you.accuracy;
  return { challenge: answer, note: answeredBefore ? 'earlier' : null };
}
