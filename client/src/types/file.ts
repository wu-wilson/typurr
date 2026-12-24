import type { OwnedCat } from './cat';
import type { Settings } from './settings';
import type { TestRecord } from './test';

/** What "Download my data" writes, from `GET /api/account/export`. Nothing reads it back in. */
export interface TypurrFile {
  format: 'typurr';
  version: 1;
  account: { sub: string; name: string | null; email: string; timeZone: string; createdAt: string };
  /** Oldest finished first. */
  tests: TestRecord[];
  cats: OwnedCat[];
  kibble: number;
  worn: string | null;
  profile: string | null;
  /** Cat ids in seat order. */
  seats: string[];
  settings: Partial<Settings>;
  /** The gifts the account received, oldest given first, with `claimedAt` null while one waits. */
  gifts: { amount: number; message: string | null; givenAt: string; claimedAt: string | null }[];
}
