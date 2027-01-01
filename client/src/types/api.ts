import type { OwnedCat } from './cat';
import type { ChallengeNews, SettledChallenge } from './challenge';
import type { Settings } from './settings';
import type { KeyCounts, TestKind } from './test';

export interface Best extends TestKind {
  wpm: number;
}

export interface Gift {
  id: number;
  amount: number;
  message: string | null;
}

export interface Me {
  sub: string;
  name: string | null;
  email: string;
  challengeName: string | null;
  kibble: number;
  cats: OwnedCat[];
  worn: string | null;
  profile: string | null;
  settings: Partial<Settings>;
  startersLeft: number;
  earnsLeftToday: number;
  bests: Best[];
  testCount: number;
  timeTypedMs: number;
  gifts: Gift[];
  challengeNews: ChallengeNews[];
  challengeTurns: number;
}

interface ServerResult {
  status: 'saved' | 'refused' | 'duplicate';
  wpm: number;
  raw: number;
  accuracy: number;
  earnSlot: number | null;
  best: boolean;
}

export interface SaveTestResult {
  result: ServerResult;
  kibble: number;
  earnsLeftToday: number;
  challenge: SettledChallenge | null;
}

export type StatsRange = 'today' | '7d' | '30d' | 'all';

export interface Stats {
  testCount: number;
  counts: Record<StatsRange, number>;
  best: { wpm: number; finishedAt: string; catId: string | null } | null;
  last10: { wpm: number; accuracy: number; consistency: number } | null;
  previous10Wpm: number | null;
  recent: { wpm: number; raw: number }[];
  keys: KeyCounts;
}

export interface CatStats {
  testsTogether: number;
  bestTogether: number | null;
}

export interface ByRarity {
  common: number;
  rare: number;
  legendary: number;
}

export interface Shop {
  cost: number;
  odds: ByRarity;
  left: ByRarity;
}

export interface GiftClaim {
  gift: Gift;
  kibble: number;
}

export interface BoxResult {
  cat: OwnedCat;
  kibble: number;
  worn: string | null;
}

export interface AccountFile {
  account: { sub: string };
}
