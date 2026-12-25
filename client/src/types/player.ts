import type { Best, Gift } from './api';
import type { OwnedCat } from './cat';
import type { Notice } from './notice';
import type { DeviceSettings, Settings } from './settings';
import type { TestInput } from './test';

/** Whether a player is signed in, which the screens wait for: `loading` until `GET /api/me` first answers, or `unreachable` when it can't. */
type AuthStatus = 'loading' | 'unreachable' | 'signedOut' | 'signedIn';

/** Where a sign in stands: waiting on Google's window, reading the account it signed in, or not finished. */
type SignInStatus = 'idle' | 'waiting' | 'signingIn' | 'failed';

/** A finished test's result, for the results screen. A guest's comes from the client's math and isn't kept. */
export interface SavedTest {
  /** Its speed and accuracy, the server's for an account and the device's for a guest, and whether it set a best. */
  record: { wpm: number; raw: number; accuracy: number; best: boolean };
  /** Kibble this test earned, 20 or 0. */
  earned: number;
  /** Saved before the account's first cat, which is why it earned nothing. */
  beforeFirstCat: boolean;
  /** The balance after it. */
  kibble: number;
  /** Earning tests left today after it, 0 to 5. */
  earnsLeftToday: number;
  /** The best it was compared with, or null for a guest or the first test in its combination. */
  previousBest: number | null;
}

/** An action that didn't go through, as far as this tab knows. */
type Failed = {
  ok: false;
  /** `failed` on an error or no answer, `stale` when its session ended before it answered or was made. */
  reason: 'failed' | 'stale';
};

/** How saving a finished test went. A failed save can be retried with the same input, which saves it once. */
export type SaveOutcome = { ok: true; saved: SavedTest } | { ok: false; reason: 'refused' } | Failed;

/** How an action that needs the server went. */
type ServerOutcome = { ok: true } | Failed;

/** How Download my data went: the name the file saved under, or nothing saved. */
type DownloadOutcome = { ok: true; name: string } | Failed;

/** How a change to the account went, `replaced` when a later change to the same thing settles it, so no line says so. */
export type ChangeOutcome = ServerOutcome | { ok: false; reason: 'replaced' };

/** How claiming a gift went: the gift, with the account already showing the balance after it. */
type GiftOutcome = { ok: true; gift: Gift } | Failed;

/** How opening a box went: its cat, which the account shows once its reveal brings it out, or too little kibble, shown at once. */
export type BoxOutcome = { ok: true; cat: OwnedCat } | { ok: false; reason: 'short' } | Failed;

/** What the screens read about the player: the account the server confirmed with changes on their way, or a guest. */
export interface PlayerState extends DeviceSettings {
  auth: AuthStatus;
  signInStatus: SignInStatus;
  /** Google's id for the account, null for a guest. */
  sub: string | null;
  /** Google's given name, else its full name, or null for a guest or an account Google gave neither. */
  name: string | null;
  /** Null for a guest. */
  email: string | null;
  kibble: number;
  /** Every cat met, oldest first. */
  cats: OwnedCat[];
  worn: string | null;
  /** The profile picture, falling back to the worn cat until one is picked. */
  profile: string | null;
  /** Every setting, with the defaults filled in for this device. A guest always has the defaults. */
  settings: Settings;
  /** Only the settings the player chose. */
  chosenSettings: Partial<Settings>;
  /** Starter boxes that can still open: those not opened, but no more than the cats not met yet, which each one needs. */
  startersLeft: number;
  earnsLeftToday: number;
  bests: Best[];
  testCount: number;
  timeTypedMs: number;
  /** Gifts not claimed yet, oldest given first. */
  gifts: Gift[];
  /** Tests whose save failed after their result had gone, oldest first, kept until they save or the session ends. */
  unsaved: TestInput[];
  /** Those tests are on their way again. */
  resending: boolean;
  /** The line the data layer raised, one at a time, or null for none. */
  notice: Notice | null;
}

/** What the screens can do, each change to the account showing at once and rolling back with a line if refused. */
export interface PlayerActions {
  /** Asks again who's here, after the server couldn't be reached as the app opened. */
  connect: () => Promise<void>;
  /** Goes on as a guest instead of waiting for the server. */
  typeAsGuest: () => void;
  saveTest: (input: TestInput) => Promise<SaveOutcome>;
  /** Keeps a test whose save failed after its result had gone, for the page's message to send again. */
  keepUnsaved: (input: TestInput) => void;
  /** Sends the tests kept again, oldest first, stopping at one that fails again. */
  resendUnsaved: () => Promise<void>;
  openBox: (kind: 'starter' | 'shop') => Promise<BoxOutcome>;
  claimGift: (id: number) => Promise<GiftOutcome>;
  wear: (catId: string) => Promise<ChangeOutcome>;
  setProfile: (catId: string) => Promise<ChangeOutcome>;
  /** Cat ids in seat order, eight at most. */
  setOut: (catIds: string[]) => Promise<ChangeOutcome>;
  setSetting: <K extends keyof Settings>(key: K, value: Settings[K] | null) => Promise<ChangeOutcome>;
  /** Keeps a setting on this device, in `localStorage`. */
  setDeviceSetting: <K extends keyof DeviceSettings>(key: K, value: DeviceSettings[K]) => void;
  /** Opens sign in's window, in the press itself. */
  signIn: () => void;
  cancelSignIn: () => void;
  /** Always lands signed out, with a line when it didn't finish on the server. */
  signOut: () => Promise<void>;
  /** Sends again a sign out that didn't finish, whose line stays up until it does. */
  retrySignOut: () => Promise<void>;
  deleteAccount: () => Promise<ServerOutcome>;
  download: () => Promise<DownloadOutcome>;
  dismissNotice: (id: number) => void;
  /** Takes a line down for the control saying the same beside itself, bringing back the line of its kind it replaced. */
  claimNotice: (id: number) => void;
}
