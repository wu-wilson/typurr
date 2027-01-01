import type { Gift, Me } from './api';
import type { OwnedCat } from './cat';
import type { ChallengeAnswer, LinkedTest, SettledChallenge } from './challenge';
import type { Notice } from './notice';
import type { Settings, SettingsPatch } from './settings';
import type { TestInput } from './test';

type AuthStatus = 'loading' | 'unreachable' | 'signedOut' | 'signedIn';

type SignInStatus = 'idle' | 'waiting' | 'signingIn' | 'failed';

type Deletion = 'none' | 'working' | 'gone';

export interface SavedTest {
  record: { wpm: number; raw: number; accuracy: number; best: boolean };
  earned: number;
  beforeFirstCat: boolean;
  kibble: number;
  earnsLeftToday: number;
  previousBest: number | null;
}

export interface UnsavedTest {
  sub: string;
  input: TestInput;
  answer?: ChallengeAnswer;
}

type Failed = {
  ok: false;
  reason: 'failed' | 'stale';
};

export type SaveOutcome = { ok: true; saved: SavedTest; challenge: SettledChallenge | null } | { ok: false; reason: 'refused' } | Failed;

type DownloadOutcome = { ok: true; name: string } | { ok: false; reason: 'limited' } | Failed;

export type ChangeOutcome = { ok: true } | { ok: false; reason: 'replaced' | 'refused' } | Failed;

type LinkOutcome = { ok: true; id: string } | Failed;

type GiftOutcome = { ok: true; gift: Gift } | Failed;

export type BoxKind = 'starter' | 'shop';

export type BoxOutcome = { ok: true; cat: OwnedCat } | { ok: false; reason: 'short' } | Failed;

export interface PlayerState extends Omit<Me, 'sub' | 'email' | 'settings'> {
  auth: AuthStatus;
  signInStatus: SignInStatus;
  deletion: Deletion;
  deleteUnanswered: boolean;
  sub: string | null;
  email: string | null;
  settings: Settings;
  chosenSettings: Partial<Settings>;
  startersLeft: number;
  unsaved: UnsavedTest[];
  resending: boolean;
  notice: Notice | null;
}

export interface PlayerActions {
  connect: () => Promise<void>;
  typeAsGuest: () => void;
  readAccount: <T>(path: string) => Promise<T>;
  readNewDay: () => void;
  saveTest: (input: TestInput, answer?: ChallengeAnswer) => Promise<SaveOutcome>;
  answerSettled: (challengeId: string) => Promise<void>;
  keepUnsaved: (test: UnsavedTest) => void;
  resendUnsaved: () => Promise<void>;
  openBox: (kind: BoxKind) => Promise<BoxOutcome>;
  holdBoxCats: () => () => void;
  showBoxCat: () => void;
  claimGift: (id: number) => Promise<GiftOutcome>;
  makeLink: (test: LinkedTest) => Promise<LinkOutcome>;
  setChallengeName: (name: string) => Promise<ChangeOutcome>;
  wear: (catId: string) => Promise<ChangeOutcome>;
  setProfile: (catId: string) => Promise<ChangeOutcome>;
  setOut: (catIds: string[]) => Promise<ChangeOutcome>;
  setSettings: (patch: SettingsPatch) => Promise<ChangeOutcome>;
  markSeen: (challengeId: string) => Promise<void>;
  countTurns: (sub: string | null, turns: number) => void;
  signIn: () => void;
  cancelSignIn: () => void;
  signInSettled: () => Promise<void>;
  signOut: () => Promise<void>;
  retrySignOut: () => Promise<void>;
  deleteAccount: () => Promise<void>;
  checkAccount: () => Promise<boolean>;
  download: () => Promise<DownloadOutcome>;
  dismissNotice: (id: number) => void;
  claimNotice: (id: number) => void;
}
