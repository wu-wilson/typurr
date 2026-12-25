import { create } from 'zustand';

import { api, ApiError } from '../lib/api';
import { bestFor, withBest } from '../lib/bests';
import { saveFile } from '../lib/file';
import { closeSignInWindow, openSignInWindow, sendSignInWindow, watchSignInWindow } from '../lib/signInWindow';
import { deviceTimeZone, localDay } from '../lib/time';
import { isPlausible, testNumbers } from '../lib/typing';

import { CAST } from '../constants/cats';
import { BOX_COST, KIBBLE_PER_TEST, SEATS, STARTER_BOXES } from '../constants/economy';
import { DESKTOP_QUERY } from '../constants/layout';
import { DEVICE_SETTING_DEFAULTS, SETTING_DEFAULTS } from '../constants/settings';
import { DESKTOP_DEFAULT_TEST, PHONE_DEFAULT_TEST } from '../constants/typing';

import type { RequestOptions } from '../lib/api';
import type { BoxResult, GiftClaim, Me, SaveTestResult } from '../types/api';
import type { OwnedCat } from '../types/cat';
import type { Notice, NoticeKind } from '../types/notice';
import type { ChangeOutcome, PlayerActions, PlayerState, SaveOutcome } from '../types/player';
import type { DeviceSettings, Settings } from '../types/settings';
import type { TestInput } from '../types/test';

/** The fields that follow the account, which a guest sees empty. */
type AccountView = Omit<PlayerState, 'signInStatus' | keyof DeviceSettings | 'unsaved' | 'resending' | 'notice'>;

/** A change to the account, laid over what the server holds until it answers. */
type Change = (me: Me) => Me;

/** A change on its way, with what it sets, so a later change to the same thing replaces it. */
interface PendingChange {
  apply: Change;
  /** Its path, or a setting's key, since each setting saves on its own. */
  sets: string;
}

/** What the tabs hear: a sign in started, the account its window signed in, a sign out or delete, or a change to read. */
type TabEvent = { kind: 'signInStarted' } | { kind: 'signInDone'; sub: string | null } | { kind: 'signedOut' } | { kind: 'accountChanged' };

/** Where this device keeps its own settings, each under its key. */
const DEVICE_PREFIX = 'typurr:';

/** The Web Lock over the session cookie, which every tab of this origin shares. */
const COOKIE_LOCK = 'typurr:cookie';

/** How long the account may go unread before a returning tab reads it again, since the day may have turned. */
const REFRESH_AFTER_MS = 10 * 60_000;

/** Desktop's layout, which opens on the 30 second test, where a phone's below it opens on the 15. */
const desktop = window.matchMedia(DESKTOP_QUERY);
/** The channel to the other tabs, or null in a browser that refuses one. */
const tabs = openTabs();

/** Counts this tab's sessions, so an answer from an earlier one never lands and its action resolves as `stale`. */
let session = 0;
/** Counts the times another tab signed in as the account already here, which gives the cookie they share a new session. */
let renewals = 0;
/** The account as the server last answered, while signed in. */
let confirmed: Me | null = null;
/** Changes not answered yet, in the order they were made. */
let pending: PendingChange[] = [];
/** The account request on its way, which the next waits for. */
let queue: Promise<unknown> = Promise.resolve();
/** Each kind of box's idempotency key, kept until a box of that kind opens, so a retry never opens a second one. */
let boxKeys: Partial<Record<'starter' | 'shop', string>> = {};
/** When the account's last read was sent (ms since the epoch), or 0 while it counts as unread. */
let readAt = 0;
let noticeId = 0;
/** The line the last one raised took the place of, which comes back if a control claims the new one. */
let displaced: { by: number; notice: Notice } | null = null;
/** Box reveals on screen. While one is, the new cat a box brings stays off the screens until the reveal shows it. */
let boxReveals = 0;
/** The cat a box brought that its reveal hasn't shown yet, which the account on screen leaves out. */
let unrevealed: string | null = null;
/** Reads asked while this tab has no session, which go on as the next one lands. */
const waiting: (() => void)[] = [];

/**
 * Opens the channel this browser's tabs share.
 * @returns The channel, or null where blocking site data refuses it, as in Firefox, which still leaves a guest to type
 */
function openTabs(): BroadcastChannel | null {
  try {
    return new BroadcastChannel('typurr');
  } catch {
    return null;
  }
}

/**
 * Fills in every setting, with this device's defaults under the player's choices.
 * @param chosen - The settings the player chose
 * @returns Every setting
 */
function withDefaults(chosen: Partial<Settings>): Settings {
  return { ...SETTING_DEFAULTS, defaultTest: desktop.matches ? DESKTOP_DEFAULT_TEST : PHONE_DEFAULT_TEST, ...chosen };
}

/**
 * Reads the settings kept on this device.
 * @returns The choices kept here, with the default for each that has none, or for all when storage can't be read
 */
function readDeviceSettings(): DeviceSettings {
  try {
    const motion = localStorage.getItem(`${DEVICE_PREFIX}reduceMotion`);
    return {
      reduceMotion: motion === 'on' || motion === 'off' ? motion : 'device',
      sound: localStorage.getItem(`${DEVICE_PREFIX}sound`) !== 'false',
    };
  } catch {
    return DEVICE_SETTING_DEFAULTS;
  }
}

/**
 * Builds a guest's view: nothing kept, every starter box still to come and the device's defaults.
 * @returns The account fields as a guest sees them
 */
function guestView(): AccountView {
  return {
    auth: 'signedOut',
    sub: null,
    name: null,
    email: null,
    kibble: 0,
    cats: [],
    worn: null,
    profile: null,
    settings: withDefaults({}),
    chosenSettings: {},
    startersLeft: STARTER_BOXES,
    earnsLeftToday: 0,
    bests: [],
    testCount: 0,
    timeTypedMs: 0,
    gifts: [],
  };
}

/**
 * Builds an account's view.
 * @param me - The account, with any changes on their way laid over it
 * @param current - The store now, whose settings object is kept while the choices behind it stay the same
 * @returns The account fields as the screens read them
 */
function accountView(me: Me, current: PlayerState): AccountView {
  return {
    auth: 'signedIn',
    sub: me.sub,
    name: me.name,
    email: me.email,
    kibble: me.kibble,
    cats: me.cats,
    worn: me.worn,
    profile: me.profile ?? me.worn,
    settings: me.settings === current.chosenSettings ? current.settings : withDefaults(me.settings),
    chosenSettings: me.settings,
    // The server counts the starter boxes not opened, but each holds a cat not met, so once the shop has met the rest
    // the boxes left can't open.
    startersLeft: Math.min(me.startersLeft, CAST.length - me.cats.length),
    earnsLeftToday: me.earnsLeftToday,
    bests: me.bests,
    testCount: me.testCount,
    timeTypedMs: me.timeTypedMs,
    gifts: me.gifts,
  };
}

/**
 * Takes a box's cat back off the account, as it was before the box opened, so nothing behind its reveal shows it first.
 * @param me - The account, holding the cat
 * @param catId - The box's cat
 * @returns The account without the cat: the kibble a shop box cost or its starter box back, and no coat when it was
 *   the first cat, which is worn as it comes
 */
function beforeBox(me: Me, catId: string): Me {
  const cat = me.cats.find((owned) => owned.id === catId);
  if (!cat) return me;
  const shop = cat.starterSlot === null;
  return {
    ...me,
    kibble: shop ? me.kibble + BOX_COST : me.kibble,
    cats: me.cats.filter((owned) => owned !== cat),
    worn: me.worn === catId ? null : me.worn,
    startersLeft: shop ? me.startersLeft : me.startersLeft + 1,
  };
}

/** Shows the account: what the server holds, with the changes on their way laid over it, less a cat a box's reveal holds. */
function show(): void {
  if (!confirmed) return;
  const me = pending.reduce((account, { apply }) => apply(account), confirmed);
  usePlayer.setState((state) => accountView(unrevealed === null ? me : beforeBox(me, unrevealed), state));
}

/** Ends this tab's session, so nothing it queued is sent and no answer still on its way lands. */
function endSession(): void {
  session++;
  confirmed = null;
  pending = [];
  queue = Promise.resolve();
  boxKeys = {};
  unrevealed = null;
}

/**
 * Starts a new session on screen, the account or a guest.
 * @param me - The account, or null for a guest
 * @param notice - The one line saying how it got here, or null for none
 */
function land(me: Me | null, notice: NoticeKind | null = null): void {
  endSession();
  confirmed = me;
  usePlayer.setState((state) => ({
    ...(me ? accountView(me, state) : guestView()),
    signInStatus: 'idle',
    unsaved: [],
    resending: false,
    notice: notice && { kind: notice, id: ++noticeId },
  }));
  for (const resume of waiting.splice(0)) resume();
  // Another tab's change that came while the account was still being read may not be in it.
  readWhenDue();
}

/**
 * Updates what the server holds from its answer, once the caller knows the session is still the one that asked.
 * @param update - The change the answer confirms
 */
function updateMe(update: Change): void {
  if (!confirmed) return;
  confirmed = update(confirmed);
  show();
}

/** Raises the line for a change that didn't save, replacing an earlier one. */
function raiseChangeFailed(): void {
  const { notice: earlier } = usePlayer.getState();
  const raised: Notice = { kind: 'changeFailed', id: ++noticeId };
  displaced = earlier && { by: raised.id, notice: earlier };
  usePlayer.setState({ notice: raised });
}

/**
 * Calls the API for the session on screen.
 * @param path - An API path beginning with `/api`
 * @param options - The method and a JSON body
 * @returns The parsed JSON. It rejects as `api` does, and a 401, a session that ended without a sign out by expiry or
 *   a delete on another device, first lands signed out with a line saying so
 */
async function call<T>(path: string, options?: RequestOptions): Promise<T> {
  const asked = session;
  const renewed = renewals;
  try {
    return await api<T>(path, options);
  } catch (err) {
    if (err instanceof ApiError && err.status === 401 && asked === session && confirmed) {
      // One sent before another tab signed in as this account carried the session that ended then, so it goes again.
      if (renewed !== renewals) return call(path, options);
      land(null, 'sessionEnded');
    }
    throw err;
  }
}

/**
 * Sends an account request once the one before it has answered, so a read of the account never crosses a write.
 * @param asked - The session it was made in. Once a sign in or out ends that, it's dropped, never sent with the next
 *   session's cookie
 * @param send - Sends the request
 * @returns The request's answer. It rejects as `send` does, or without sending when the session changed
 */
function inTurn<T>(asked: number, send: () => Promise<T>): Promise<T> {
  const turn = queue.then(() => {
    if (asked !== session) throw new Error('The session changed');
    return send();
  });
  queue = turn.catch(() => undefined);
  return turn;
}

/**
 * Sends a request that lands once however often it's sent, and once more when the network drops it or its answer.
 * @param asked - The session it's sent in, since once that changes the cookie may be another account's
 * @param send - Sends it
 * @returns The answer. It rejects as `send` does, at once on a timeout, which has waited long enough
 */
function sendTwice<T>(asked: number, send: () => Promise<T>): Promise<T> {
  return send().catch((err: unknown) => (err instanceof TypeError && asked === session ? send() : Promise.reject(err)));
}

/**
 * Sends a change to the account in its turn, and once more when the network drops it or its answer, then tells the tabs.
 * @param asked - The session it was made in
 * @param path - An API path beginning with `/api`
 * @param options - The method and a JSON body
 * @returns The parsed JSON. It rejects as `call` does, or without sending when the session changed. A change that failed
 *   may still have landed, so it leaves the account counting as unread
 */
function write<T>(asked: number, path: string, options: RequestOptions): Promise<T> {
  const tellTabs = (): void => tabs?.postMessage({ kind: 'accountChanged' } satisfies TabEvent);
  return inTurn(asked, () =>
    sendTwice(asked, () => call<T>(path, options)).then(
      (answer) => {
        tellTabs();
        return answer;
      },
      (err: unknown) => {
        if (asked === session) readAt = 0;
        // One that got no answer may still have landed, so they read too.
        if (!(err instanceof ApiError)) tellTabs();
        throw err;
      },
    ),
  );
}

/**
 * Holds the cookie's lock for a request or a sign in, so an answer that clears the cookie never lands on a later sign in.
 * @param options - `exclusive` for a sign in, which waits for the sign outs and deletes on their way in any tab, else
 *   `shared`, with `ifAvailable` to give up rather than wait for a sign in
 * @param send - Sends the request or runs the sign in, told whether the lock was taken. Without Web Locks, as in
 *   Safari's Lockdown Mode or where blocking site data refuses them, it runs at once as if it were
 * @returns What `send` resolves to. It rejects as `send` does
 */
async function withCookieLock<T>(options: LockOptions, send: (locked: boolean) => Promise<T>): Promise<T> {
  if (!('locks' in navigator)) return send(true);
  let answered = false;
  try {
    return await navigator.locks.request(COOKIE_LOCK, options, (lock) => {
      answered = true;
      return send(lock !== null);
    });
  } catch (err) {
    if (answered) throw err;
    // Site data blocked for the app alone refuses the lock while the API's cookie still works, so a sign out still goes.
    return send(true);
  }
}

/**
 * Reads the account again, keeping changes on their way while it's the same account, and what's shown on a failure.
 * @returns Resolves once the answer has landed or been dropped, never rejecting
 */
async function refresh(): Promise<void> {
  const asked = session;
  readAt = Date.now();
  let me: Me;
  try {
    me = await inTurn(asked, () => call<Me>('/api/me'));
  } catch {
    // Still unread, so the next return to this tab reads it again. A 401 has already landed signed out.
    if (asked === session) readAt = 0;
    return;
  }
  if (asked !== session) return;
  // Another tab may have signed in, as this account or another.
  if (confirmed?.sub === me.sub) updateMe(() => me);
  else land(me);
}

/** Reads the account again on a tab that's on screen, once it has gone too long unread. */
function readWhenDue(): void {
  // `Math.abs`, since a device's clock set back leaves the last read in its future.
  if (document.visibilityState === 'visible' && confirmed && Math.abs(Date.now() - readAt) > REFRESH_AFTER_MS) void refresh();
}

/**
 * Follows a sign in, here or in another tab, which shares this tab's cookie.
 * @param sub - The account it signed in
 * @returns Resolves once that account shows, or a guest when it can't be read
 */
async function follow(sub: string): Promise<void> {
  // The changes on their way still belong to the account on screen, so it's read in turn after them.
  if (confirmed?.sub === sub) {
    renewals++;
    return refresh();
  }
  // What this tab queued would go out with another account's cookie, so the session ends at once. The old account
  // stays on screen until the new one answers, with nothing sent or read for it, though Sign out still signs out.
  endSession();
  const asked = session;
  readAt = Date.now();
  // An account that can't be read leaves a guest.
  const me = await inTurn(asked, () => sendTwice(asked, () => api<Me>('/api/me'))).catch(() => null);
  if (asked === session) land(me);
}

/**
 * Lands how sign in's window ended: every tab follows the account it signed in, and the tab that opened it settles.
 * @param sub - The account it signed in, or `null` when it didn't finish
 * @returns Resolves once the account shows, or the opening tab says the sign in didn't finish
 */
async function signInDone(sub: string | null): Promise<void> {
  const opened = usePlayer.getState().signInStatus === 'waiting';
  if (sub === null) {
    if (opened) usePlayer.setState({ signInStatus: 'failed' });
    return;
  }
  if (!opened) return follow(sub);
  usePlayer.setState({ signInStatus: 'signingIn' });
  await follow(sub);
  usePlayer.setState({ signInStatus: confirmed?.sub === sub ? 'idle' : 'failed' });
}

/**
 * Settles once a sign in no longer waits on its window or the account it signed in.
 * @returns Resolves as the sign in lands, fails or is cancelled
 */
function signInSettled(): Promise<void> {
  const settled = (): boolean => !['waiting', 'signingIn'].includes(usePlayer.getState().signInStatus);
  return new Promise((resolve) => {
    if (settled()) return resolve();
    const stop = usePlayer.subscribe(() => {
      if (!settled()) return;
      stop();
      resolve();
    });
  });
}

/**
 * Settles a delete that failed, since one whose answer was lost may still have deleted the account.
 * @param asked - The session it was made in
 * @param err - Why it failed
 * @returns Resolves when it got no answer and the account is gone, and rejects with `err` otherwise
 */
async function goneAnyway(asked: number, err: unknown): Promise<void> {
  if (err instanceof ApiError) throw err;
  const gone = await api('/api/me').then(
    () => false,
    (again: unknown) => again instanceof ApiError && again.status === 401,
  );
  if (!gone || asked !== session) throw err;
}

/** Drops the account on screen once a sign out or delete in any tab clears the cookie, with no line as the player chose it. */
function cookieCleared(): void {
  // A tab that couldn't reach the server knows who's here now too: a guest.
  if (usePlayer.getState().auth !== 'signedOut') {
    land(null);
    return;
  }
  // An account still being read for another tab's sign in is dropped too, and so is the line about a sign out that hadn't
  // finished.
  endSession();
  usePlayer.setState((state) => (state.notice?.kind === 'signOutFailed' ? { notice: null } : state));
}

/**
 * Ends the session on the server and tells the tabs, or raises the line saying the sign out didn't finish.
 * @param options - How it waits for the cookie's lock
 * @returns Resolves once the server or the line has answered, never rejecting
 */
async function sendSignOut(options: LockOptions): Promise<void> {
  try {
    // One signed in while this waited for the lock ends with it, so every tab hears again, before the lock lets another
    // sign in go.
    await withCookieLock(options, async (locked) => {
      if (!locked) throw new Error('The cookie is changing');
      await sendTwice(session, () => api('/api/auth/sign-out', { method: 'POST', body: {} }));
      cookieCleared();
      tabs?.postMessage({ kind: 'signedOut' } satisfies TabEvent);
    });
  } catch {
    // A session the server never heard end lasts until it expires, or until a sign in here, which ends it. A line still
    // up from the last try keeps its id, so it's the same line with its step back.
    usePlayer.setState((state) => {
      if (state.auth !== 'signedOut') return state;
      return { notice: { kind: 'signOutFailed', id: state.notice?.kind === 'signOutFailed' ? state.notice.id : ++noticeId } };
    });
  }
}

/**
 * Shows a change at once and sends it in turn, taking it back with a line when the server doesn't take it.
 * @param apply - The change, laid over the account
 * @param path - The endpoint it's sent to with `PUT`
 * @param body - The request's JSON body
 * @param sets - What it sets, the path unless it's a setting's key, which a later change to the same thing shares
 * @returns `ok`, or `failed` once it's taken back. `stale` when the session ended meanwhile or there was none here, and
 *   `replaced` when a later change to the same thing, still on its way, already shows over it and settles how it ends,
 *   so nothing goes back and no line says so
 */
async function change(apply: Change, path: string, body: unknown, sets = path): Promise<ChangeOutcome> {
  const asked = session;
  if (!confirmed) return { ok: false, reason: 'stale' };
  const sent: PendingChange = { apply, sets };
  pending = [...pending, sent];
  show();
  try {
    await write(asked, path, { method: 'PUT', body });
  } catch {
    if (asked !== session) return { ok: false, reason: 'stale' };
    const replaced = pending.slice(pending.indexOf(sent) + 1).some((later) => later.sets === sets);
    pending = pending.filter((item) => item !== sent);
    show();
    if (replaced) return { ok: false, reason: 'replaced' };
    raiseChangeFailed();
    return { ok: false, reason: 'failed' };
  }
  if (asked !== session) return { ok: false, reason: 'stale' };
  pending = pending.filter((item) => item !== sent);
  updateMe(apply);
  return { ok: true };
}

/**
 * Seats cats in the order given and sends the rest home.
 * @param cats - Every cat met
 * @param out - The ids of the cats out, in seat order
 * @returns The cats with their seats
 */
function seatCats(cats: OwnedCat[], out: readonly string[]): OwnedCat[] {
  return cats.map((cat) => {
    const index = out.indexOf(cat.id);
    return { ...cat, out: index >= 0 ? index + 1 : null };
  });
}

/**
 * Chooses one setting, or puts it back to its default.
 * @param settings - The settings chosen so far
 * @param key - The setting
 * @param value - Its new value, or null for its default
 * @returns The settings chosen after it
 */
function withSetting<K extends keyof Settings>(settings: Partial<Settings>, key: K, value: Settings[K] | null): Partial<Settings> {
  const next = { ...settings };
  if (value === null) delete next[key];
  else next[key] = value;
  return next;
}

/**
 * Works out a guest's result with the server's formulas, keeping it nowhere.
 * @param input - The finished test
 * @returns The result, which earns nothing and sets no best
 */
function guestResult(input: TestInput): SaveOutcome {
  const record = { ...testNumbers(input), best: false };
  return { ok: true, saved: { record, earned: 0, beforeFirstCat: false, kibble: 0, earnsLeftToday: 0, previousBest: null } };
}

/**
 * Saves a test to the account, taking the balance and earns left from the answer and adding it to the bests and totals.
 * @param input - The finished test, already plausible by the device's checks
 * @returns The saved result, `refused` when the server turned it away, `failed` on any other error or no answer, or
 *   `stale` when the session ended meanwhile
 */
async function saveToAccount(input: TestInput): Promise<SaveOutcome> {
  const asked = session;
  const body = { test: input, timeZone: deviceTimeZone() };
  let answer: SaveTestResult;
  try {
    answer = await write<SaveTestResult>(asked, '/api/tests', { method: 'POST', body });
  } catch (err) {
    if (asked !== session) return { ok: false, reason: 'stale' };
    // A test the server's schema turns away would be turned away again, so a retry can't help.
    if (err instanceof ApiError && err.status === 400) return { ok: false, reason: 'refused' };
    return { ok: false, reason: 'failed' };
  }
  if (asked !== session || !confirmed) return { ok: false, reason: 'stale' };
  const { result, kibble, earnsLeftToday } = answer;
  if (result.status === 'refused') return { ok: false, reason: 'refused' };
  const { wpm, raw, accuracy, best } = result;
  // The server's account once every earlier save and box has answered, which the test was saved to, so a cat a box's
  // reveal still holds back counts.
  const { cats, bests, kibble: before } = confirmed;
  const earned = result.earnSlot === null ? 0 : KIBBLE_PER_TEST;
  if (result.status === 'saved') {
    updateMe((me) => ({
      ...me,
      kibble,
      earnsLeftToday,
      bests: withBest(me.bests, { ...input, wpm }),
      testCount: me.testCount + 1,
      timeTypedMs: me.timeTypedMs + input.durationMs,
    }));
  }
  const catless = cats.length === 0;
  // A retry whose first answer was lost may already be in the account last read, so it's read again, never counted twice.
  // So is an account that doesn't explain the answer, by its balance or by earning with no cat, since a box or a gift went
  // by unseen, as on another device.
  if (result.status === 'duplicate' || kibble !== before + earned || (catless && earned > 0)) void refresh();
  const record = { wpm, raw, accuracy, best };
  const beforeFirstCat = catless && earned === 0;
  const saved = { record, earned, beforeFirstCat, kibble, earnsLeftToday, previousBest: bestFor(bests, input) };
  return { ok: true, saved };
}

/** The player as the screens read it and what they do: an account in memory whose every action calls the API, or a guest. */
export const usePlayer = create<PlayerState & PlayerActions>()((set, get) => ({
  ...guestView(),
  auth: 'loading',
  signInStatus: 'idle',
  ...readDeviceSettings(),
  unsaved: [],
  resending: false,
  notice: null,

  connect: start,

  typeAsGuest: () => land(null),

  saveTest: async (input) => {
    if (!isPlausible(input)) return { ok: false, reason: 'refused' };
    if (confirmed) return saveToAccount(input);
    // An account still on screen while another tab's sign in is read has no session here, so its test can't save.
    return get().auth === 'signedIn' ? { ok: false, reason: 'stale' } : guestResult(input);
  },

  keepUnsaved: (input) => set((state) => ({ unsaved: [...state.unsaved, input] })),

  resendUnsaved: async () => {
    const asked = session;
    set({ resending: true });
    for (const input of get().unsaved) {
      const outcome = await get().saveTest(input);
      if (asked !== session) return;
      // The rest wait with it, since they'd most likely fail too.
      if (!outcome.ok && outcome.reason === 'failed') break;
      set((state) => ({ unsaved: state.unsaved.filter((kept) => kept !== input) }));
    }
    set({ resending: false });
  },

  openBox: async (kind) => {
    const asked = session;
    if (!confirmed) return { ok: false, reason: 'stale' };
    const requestId = boxKeys[kind] ?? crypto.randomUUID();
    boxKeys[kind] = requestId;
    let box: BoxResult;
    try {
      box = await write<BoxResult>(asked, '/api/boxes', { method: 'POST', body: { requestId, kind } });
    } catch (err) {
      if (asked !== session) return { ok: false, reason: 'stale' };
      if (!(err instanceof ApiError && err.status === 409)) return { ok: false, reason: 'failed' };
      const balance: unknown = err.body && typeof err.body === 'object' ? Reflect.get(err.body, 'kibble') : null;
      if (typeof balance === 'number') {
        updateMe((me) => ({ ...me, kibble: balance }));
        // The shop offers a box only with the kibble for it, so another tab or device has spent that on a cat, which this
        // reads.
        void refresh();
        return { ok: false, reason: 'short' };
      }
      // No starter box is left or every cat is met, which another tab or device may have changed, so it answers once the
      // account is read again and its screens can follow what the server holds.
      await refresh();
      return { ok: false, reason: asked === session ? 'failed' : 'stale' };
    }
    if (asked !== session || !confirmed) return { ok: false, reason: 'stale' };
    // A newer box of this kind keeps its own key for its retry.
    if (boxKeys[kind] === requestId) delete boxKeys[kind];
    const { cats, kibble, startersLeft } = confirmed;
    // A retried key answers with the cat it already opened, which counts once.
    const isNew = !cats.some((cat) => cat.id === box.cat.id);
    // A reveal on screen brings the new cat out itself, so until then the screens behind it keep the account as it was.
    if (boxReveals > 0 && isNew) unrevealed = box.cat.id;
    updateMe((me) => ({
      ...me,
      kibble: box.kibble,
      worn: box.worn,
      cats: isNew ? [...me.cats, box.cat] : me.cats,
      startersLeft: isNew && kind === 'starter' ? me.startersLeft - 1 : me.startersLeft,
    }));
    // A new cat in any seat or starter box but the next one here, or a balance this box doesn't explain, means another
    // tab or device has changed the account, so it's read again.
    const seated = cats.filter((cat) => cat.out !== null).length;
    const nextSeat = seated < SEATS ? seated + 1 : null;
    const nextStarter = kind === 'starter' ? STARTER_BOXES - startersLeft + 1 : null;
    const spent = isNew && kind === 'shop' ? BOX_COST : 0;
    if ((isNew && (box.cat.out !== nextSeat || box.cat.starterSlot !== nextStarter)) || box.kibble !== kibble - spent) void refresh();
    return { ok: true, cat: box.cat };
  },

  claimGift: async (id) => {
    const asked = session;
    if (!confirmed) return { ok: false, reason: 'stale' };
    let claim: GiftClaim;
    try {
      claim = await write<GiftClaim>(asked, `/api/gifts/${id}/claim`, { method: 'POST', body: {} });
    } catch (err) {
      if (asked !== session) return { ok: false, reason: 'stale' };
      // A gift that's gone, as when it was taken back, leaves the list once the account is read again.
      if (err instanceof ApiError && err.status === 404) await refresh();
      return { ok: false, reason: asked === session ? 'failed' : 'stale' };
    }
    if (asked !== session || !confirmed) return { ok: false, reason: 'stale' };
    const expected = confirmed.kibble + claim.gift.amount;
    updateMe((me) => ({ ...me, kibble: claim.kibble, gifts: me.gifts.filter((gift) => gift.id !== id) }));
    // A balance the gift doesn't explain means the account has changed unseen, as with a box.
    if (claim.kibble !== expected) void refresh();
    return { ok: true, gift: claim.gift };
  },

  wear: (catId) => change((me) => ({ ...me, worn: catId }), '/api/me/worn', { catId }),

  setProfile: (catId) => change((me) => ({ ...me, profile: catId }), '/api/me/profile', { catId }),

  setOut: (catIds) => change((me) => ({ ...me, cats: seatCats(me.cats, catIds) }), '/api/me/out', { out: catIds }),

  setSetting: (key, value) =>
    change((me) => ({ ...me, settings: withSetting(me.settings, key, value) }), '/api/me/settings', { settings: { [key]: value } }, key),

  setDeviceSetting: (key, value) => {
    set((state) => ({ ...state, [key]: value }));
    try {
      if (value === DEVICE_SETTING_DEFAULTS[key]) localStorage.removeItem(DEVICE_PREFIX + key);
      else localStorage.setItem(DEVICE_PREFIX + key, String(value));
    } catch {
      // Storage that can't be written still leaves the choice in place for this visit.
    }
  },

  signIn: () => {
    const status = get().signInStatus;
    if (status === 'waiting' || status === 'signingIn') return;
    // The window answers on the tabs' channel, so without one a sign in can't finish.
    if (!tabs || !openSignInWindow()) {
      set({ signInStatus: 'failed' });
      return;
    }
    set({ signInStatus: 'waiting' });
    watchSignInWindow(
      () => get().signInStatus === 'waiting',
      () => set({ signInStatus: 'failed' }),
    );
    tabs.postMessage({ kind: 'signInStarted' } satisfies TabEvent);
    // The cookie's lock stays taken while the window is out, so a sign out or delete on its way in any tab answers before
    // the window goes on to Google, and none starts until this sign in settles.
    void withCookieLock({ mode: 'exclusive' }, async () => {
      // Settled while it waited, as when another tab's sign in lands here first, its window never left its blank page.
      if (get().signInStatus !== 'waiting') {
        closeSignInWindow();
        return;
      }
      if (!sendSignInWindow(deviceTimeZone())) set({ signInStatus: 'failed' });
      await signInSettled();
    });
  },

  cancelSignIn: () => {
    closeSignInWindow();
    set({ signInStatus: 'idle' });
  },

  signOut: async () => {
    // Even while another tab's sign in is read, which this ends too, since the tabs share the cookie.
    if (get().auth !== 'signedIn') return;
    land(null);
    tabs?.postMessage({ kind: 'signedOut' } satisfies TabEvent);
    await sendSignOut({ mode: 'shared' });
  },

  retrySignOut: async () => {
    set(({ notice }) => ({ notice: notice && { ...notice, retrying: true } }));
    // Never once a sign in has taken the lock, since waiting for it would sign out the account it signs in.
    await sendSignOut({ mode: 'shared', ifAvailable: true });
  },

  deleteAccount: async () => {
    const asked = session;
    if (!confirmed) return { ok: false, reason: 'stale' };
    try {
      // Never once another tab's sign in has taken the lock, since waiting for it would delete the account it signs in.
      // The other tabs hear before the lock lets another sign in go, so none drops the account it signs in next.
      await inTurn(asked, () =>
        withCookieLock({ mode: 'shared', ifAvailable: true }, async (locked) => {
          if (!locked || asked !== session) throw new Error('The cookie is changing');
          await call('/api/account', { method: 'DELETE', body: {} }).catch((err: unknown) => goneAnyway(asked, err));
          if (asked === session) tabs?.postMessage({ kind: 'signedOut' } satisfies TabEvent);
        }),
      );
    } catch {
      return { ok: false, reason: asked === session ? 'failed' : 'stale' };
    }
    if (asked === session) {
      land(null);
      return { ok: true };
    }
    // Signed out meanwhile, as from another tab, the page still says the account is gone, never over another account.
    return get().auth === 'signedOut' ? { ok: true } : { ok: false, reason: 'stale' };
  },

  download: async () => {
    const asked = session;
    if (!confirmed) return { ok: false, reason: 'stale' };
    try {
      // In turn, so the file holds every change made before it was asked for.
      const file = await inTurn(asked, () => call('/api/account/export'));
      if (asked !== session) return { ok: false, reason: 'stale' };
      return { ok: true, name: saveFile(file) };
    } catch {
      return { ok: false, reason: asked === session ? 'failed' : 'stale' };
    }
  },

  dismissNotice: (id) => set((state) => (state.notice?.id === id ? { notice: null } : state)),

  claimNotice: (id) =>
    set((state) => {
      if (state.notice?.id !== id) return state;
      return { notice: displaced?.by === id ? displaced.notice : null };
    }),
}));

/**
 * Holds back the cat a box brings while its reveal is on screen, until `showBoxCat`.
 * @returns Lets go as the reveal closes, showing a cat it never brought out
 */
export function holdBoxCats(): () => void {
  boxReveals++;
  return () => {
    boxReveals--;
    if (boxReveals === 0) showBoxCat();
  };
}

/** Shows the cat a box brought, with all it changed on the account, as its reveal brings it out. */
export function showBoxCat(): void {
  if (unrevealed === null) return;
  unrevealed = null;
  show();
}

/** Reads the account again once its last read was on an earlier day, since its earning tests start over at midnight. */
export function readNewDay(): void {
  // One that counts as unread waits for the tab's return, since a box that failed may still have brought its cat.
  if (confirmed && readAt !== 0 && localDay(new Date(readAt)) !== localDay(new Date())) void refresh();
}

/**
 * Reads from the API for the account on screen, as the data hooks do, so a 401 there lands signed out like any other.
 * @param path - An API path beginning with `/api`
 * @returns The parsed JSON. It rejects as `api` does. Asked with no session here, or answered after its session ended,
 *   as when another tab signs in, it reads again once the next session lands as the same account, and never settles
 *   once another account or a guest lands, since the cookie may already be theirs and they load their own
 */
export async function readAccount<T>(path: string): Promise<T> {
  const { sub } = usePlayer.getState();
  for (;;) {
    const asked = session;
    if (confirmed) {
      try {
        const answer = await call<T>(path);
        if (asked === session) return answer;
      } catch (err) {
        if (asked === session) throw err;
      }
    }
    if (asked === session) await new Promise<void>((resume) => waiting.push(resume));
    // An answer that belongs to no account on screen never comes, so the page neither shows it nor says it failed.
    if (usePlayer.getState().sub !== sub) return new Promise<T>(() => {});
  }
}

/**
 * Asks who's here as the app opens: `GET /api/me` fills the account, and a 401 leaves a guest with this device's defaults.
 * @returns Resolves once an account or a guest has landed, or the store says the server is unreachable, never rejecting
 */
async function start(): Promise<void> {
  const asked = session;
  readAt = Date.now();
  try {
    const me = await api<Me>('/api/me');
    if (asked === session) land(me);
  } catch (err) {
    if (asked !== session) return;
    if (err instanceof ApiError && err.status === 401) land(null);
    else usePlayer.setState({ auth: 'unreachable' });
  }
}

/** The first read of the account. News from another tab waits for it, so this older answer never lands last. */
const starting = start();

desktop.addEventListener('change', () => usePlayer.setState((state) => ({ settings: withDefaults(state.chosenSettings) })));

// Another tab changed a setting kept on this device.
window.addEventListener('storage', () => usePlayer.setState(readDeviceSettings()));

tabs?.addEventListener('message', (event: MessageEvent<TabEvent>) => {
  void starting.then(() => {
    if (event.data.kind === 'signInStarted') {
      // The player has moved on to that tab's sign in, so one still waiting here lets go of the lock it needs.
      const { signInStatus, cancelSignIn } = usePlayer.getState();
      return signInStatus === 'waiting' ? cancelSignIn() : undefined;
    }
    if (event.data.kind === 'signInDone') return signInDone(event.data.sub);
    if (event.data.kind === 'accountChanged') {
      // On screen it reads the account at once, and out of sight as it comes back.
      readAt = 0;
      return readWhenDue();
    }
    // The tabs share one cookie, so this session ended too.
    cookieCleared();
  });
});

document.addEventListener('visibilitychange', readWhenDue);

// A page the browser keeps for Back and Forward comes back as it was, though the account, or who's signed in, may have
// changed since, so it counts as unread. Its restore reads it once, on `visibilitychange` where that comes first, or
// else on `pageshow`.
window.addEventListener('pagehide', (event) => {
  if (event.persisted) readAt = 0;
});

window.addEventListener('pageshow', (event) => {
  if (!event.persisted || readAt !== 0) return;
  // One that never learned who's here asks as it did when it opened, since only that lands a guest.
  const { auth } = usePlayer.getState();
  void (auth === 'loading' || auth === 'unreachable' ? start() : refresh());
});
