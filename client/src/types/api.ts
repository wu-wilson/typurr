import type { OwnedCat } from './cat';
import type { Settings } from './settings';
import type { KeyCounts, TestKind } from './test';

/** A personal best for one combination. */
export interface Best extends TestKind {
  wpm: number;
}

/** A gift of kibble, as `GET /api/me` lists it while it waits and its claim answers it. */
export interface Gift {
  id: number;
  amount: number;
  /** The note it came with, or null when there's none. */
  message: string | null;
}

/** The signed in account, from `GET /api/me`. */
export interface Me {
  sub: string;
  name: string | null;
  email: string;
  kibble: number;
  cats: OwnedCat[];
  worn: string | null;
  profile: string | null;
  settings: Partial<Settings>;
  /** 3 minus the starter boxes opened. */
  startersLeft: number;
  /** 0 to 5, on today in the account's zone. */
  earnsLeftToday: number;
  /** One per combination with a test. */
  bests: Best[];
  testCount: number;
  timeTypedMs: number;
  /** Not claimed yet, oldest given first. */
  gifts: Gift[];
}

/** The server's word on one saved test. */
interface TestResult {
  /** `duplicate` returns the first result, read back from its row. */
  status: 'saved' | 'refused' | 'duplicate';
  wpm: number;
  raw: number;
  accuracy: number;
  /** Which of its local day's five slots it earned in, or null when it earned nothing. */
  earnSlot: number | null;
  best: boolean;
}

/** `POST /api/tests`'s answer, with the balance and the earning tests left today after the test. */
export interface SaveTestResult {
  result: TestResult;
  kibble: number;
  earnsLeftToday: number;
}

/** The local days the stats cover: today, the last 7 or 30 days, or all time. */
export type StatsRange = 'today' | '7d' | '30d' | 'all';

/** One combination's stats over one range, from `GET /api/stats`. Everything but `counts` covers the range alone. */
export interface Stats {
  /** Tests in the range. */
  testCount: number;
  /** Tests in each range, for the range picker. */
  counts: Record<StatsRange, number>;
  best: { wpm: number; finishedAt: string; catId: string | null } | null;
  last10: { wpm: number; accuracy: number; consistency: number } | null;
  /** The average wpm of up to 10 tests before the last 10, for "up 4". */
  previous10Wpm: number | null;
  /** The last 50, oldest first. */
  recent: { wpm: number; raw: number }[];
  keys: KeyCounts;
}

/** The tests worn with one cat, from `GET /api/cats/:id`. */
export interface CatPage {
  testsTogether: number;
  /** The highest wpm among them, or null before the first. */
  bestTogether: number | null;
}

/** Odds or counts per rarity. */
export interface ByRarity {
  common: number;
  rare: number;
  legendary: number;
}

/** The shop, from `GET /api/shop`. */
export interface Shop {
  cost: number;
  odds: ByRarity;
  /** Cats not met yet, per rarity. */
  left: ByRarity;
}

/** A gift claimed by `POST /api/gifts/:id/claim`, with the balance after it. */
export interface GiftClaim {
  gift: Gift;
  kibble: number;
}

/** A box opened by `POST /api/boxes`. */
export interface BoxResult {
  cat: OwnedCat;
  kibble: number;
  worn: string | null;
}
