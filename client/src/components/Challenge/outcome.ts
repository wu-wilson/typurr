import { wholeSpeeds } from '../Test/speed';

import { fromAnotherAccount, numbersOf, waitsForSignIn } from '../../hooks/useTestResult';

import type { TestResult } from '../../hooks/useTestResult';
import type { DoneChallenge } from '../../types/challenge';

export type AnswerNote = 'signIn' | 'refused' | 'sending' | 'unsaved' | 'sent' | 'taken' | 'expired' | 'own' | 'unsent' | 'earlier';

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
  const typed: DoneChallenge = { status: 'done', id, kind, you, them, unseen: false, wins: null, rematch: null };
  if (save.status === 'guest') return { challenge: typed, note: waitsForSignIn(result) ? 'signIn' : 'refused' };
  if (fromAnotherAccount(result, sub) || save.status === 'refused') return { challenge: typed, note: null };
  if (save.status === 'saving') return { challenge: typed, note: 'sending' };
  if (save.status !== 'saved') return { challenge: typed, note: 'unsaved' };
  const answer = save.challenge;
  if (answer?.status === 'taken' || answer?.status === 'expired' || answer?.status === 'own') return { challenge: typed, note: answer.status };
  if (answer?.status !== 'done') return { challenge: typed, note: 'unsent' };
  const answeredBefore = answer.you.wpm !== you.wpm || answer.you.accuracy !== you.accuracy;
  if (answeredBefore) return { challenge: answer, note: 'earlier' };
  return { challenge: answer, note: sub === null ? null : 'sent' };
}
