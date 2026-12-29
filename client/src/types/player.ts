import type { Best, Gift } from './api';
import type { OwnedCat } from './cat';
import type { Notice } from './notice';
import type { DeviceSettings, Settings } from './settings';
import type { TestInput } from './test';

type AuthStatus = 'loading' | 'unreachable' | 'signedOut' | 'signedIn';

type SignInStatus = 'idle' | 'waiting' | 'signingIn' | 'failed';

export interface SavedTest {
  record: { wpm: number; raw: number; accuracy: number; best: boolean };
  earned: number;
  beforeFirstCat: boolean;
  kibble: number;
  earnsLeftToday: number;
  previousBest: number | null;
}

type Failed = {
  ok: false;
  reason: 'failed' | 'stale';
};

export type SaveOutcome = { ok: true; saved: SavedTest } | { ok: false; reason: 'refused' } | Failed;

type ServerOutcome = { ok: true } | Failed;

type DownloadOutcome = { ok: true; name: string } | { ok: false; reason: 'limited' } | Failed;

export type ChangeOutcome = ServerOutcome | { ok: false; reason: 'replaced' };

type GiftOutcome = { ok: true; gift: Gift } | Failed;

export type BoxOutcome = { ok: true; cat: OwnedCat } | { ok: false; reason: 'short' } | Failed;

export interface PlayerState extends DeviceSettings {
  auth: AuthStatus;
  signInStatus: SignInStatus;
  sub: string | null;
  name: string | null;
  email: string | null;
  kibble: number;
  cats: OwnedCat[];
  worn: string | null;
  profile: string | null;
  settings: Settings;
  chosenSettings: Partial<Settings>;
  startersLeft: number;
  earnsLeftToday: number;
  bests: Best[];
  testCount: number;
  timeTypedMs: number;
  gifts: Gift[];
  unsaved: TestInput[];
  resending: boolean;
  notice: Notice | null;
}

export interface PlayerActions {
  connect: () => Promise<void>;
  typeAsGuest: () => void;
  saveTest: (input: TestInput) => Promise<SaveOutcome>;
  keepUnsaved: (input: TestInput) => void;
  resendUnsaved: () => Promise<void>;
  openBox: (kind: 'starter' | 'shop') => Promise<BoxOutcome>;
  claimGift: (id: number) => Promise<GiftOutcome>;
  wear: (catId: string) => Promise<ChangeOutcome>;
  setProfile: (catId: string) => Promise<ChangeOutcome>;
  setOut: (catIds: string[]) => Promise<ChangeOutcome>;
  setSetting: <K extends keyof Settings>(key: K, value: Settings[K] | null) => Promise<ChangeOutcome>;
  setDeviceSetting: <K extends keyof DeviceSettings>(key: K, value: DeviceSettings[K]) => void;
  signIn: () => void;
  cancelSignIn: () => void;
  signOut: () => Promise<void>;
  retrySignOut: () => Promise<void>;
  deleteAccount: () => Promise<ServerOutcome>;
  download: () => Promise<DownloadOutcome>;
  dismissNotice: (id: number) => void;
  claimNotice: (id: number) => void;
}
