import type { TestKind } from './test';

export interface Side {
  name: string | null;
  catId: string | null;
  wpm: number;
  accuracy: number;
  speeds: number[];
}

export interface ChallengeNews {
  id: string;
  kind: 'finished' | 'rematch';
  name: string | null;
}

export interface OpenChallenge {
  status: 'open';
  id: string;
  kind: TestKind;
  words: string[];
  rematch: boolean;
  them: Side;
}

export interface DoneChallenge {
  status: 'done';
  id: string;
  kind: TestKind;
  you: Side;
  them: Side;
  wins: { you: number; them: number } | null;
  rematch: { id: string; turn: 'you' | 'them' } | null;
  unseen?: boolean;
}

interface ClosedChallenge {
  status: 'taken' | 'expired';
  id: string;
  name: string | null;
  catId: string | null;
}

export type Challenge = OpenChallenge | DoneChallenge | { status: 'waiting'; id: string } | ClosedChallenge;

export type SettledChallenge = Challenge | { status: 'own'; id: string };

export interface ListedChallenge {
  id: string;
  name: string | null;
  catId: string | null;
}

export interface WaitingChallenge extends ListedChallenge {
  rematch: boolean;
  expiresAt: string;
}

export interface FinishedChallenge extends ListedChallenge {
  wpm: { you: number; them: number };
}

export interface ChallengeLists {
  yourTurn: ListedChallenge[];
  waiting: WaitingChallenge[];
  finished: FinishedChallenge[];
}

export interface Rematch {
  sub: string;
  of: string;
  name: string | null;
  kind: TestKind;
}

export type ChallengeAnswer = { id: string; speeds: number[] } | { rematchOf: string; words: string[]; speeds: number[] };

export interface LinkedTest {
  clientId: string;
  words: string[];
  speeds: number[];
}

export interface ChallengeLink {
  id: string;
}
