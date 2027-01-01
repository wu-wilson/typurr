import { create } from 'zustand';

import { api, ApiError, isNetworkDrop, mayHaveLanded } from '../lib/api';
import { bestFor, withBest } from '../lib/bests';
import { saveFile } from '../lib/file';
import { choicesOf } from '../lib/settings';
import { closeSignInWindow, openSignInWindow, sendSignInWindow, watchFocusDuringSignIn } from '../lib/signInWindow';
import { deviceTimeZone, localDay } from '../lib/time';
import { isPlausible, testNumbers } from '../lib/typing';

import { CAST } from '../constants/cats';
import { PRESS_OVER_MS } from '../constants/config';
import { BOX_COST, KIBBLE_PER_TEST, SEATS, STARTER_BOXES } from '../constants/economy';
import { DESKTOP_QUERY } from '../constants/layout';
import { DEVICE_SETTING_DEFAULTS, SETTING_DEFAULTS } from '../constants/settings';
import { DESKTOP_DEFAULT_TEST, PHONE_DEFAULT_TEST } from '../constants/typing';

import type { RequestOptions } from '../lib/api';
import type { AccountFile, BoxResult, GiftClaim, Me, SaveTestResult } from '../types/api';
import type { OwnedCat } from '../types/cat';
import type { ChallengeAnswer, ChallengeLink } from '../types/challenge';
import type { Notice, NoticeKind } from '../types/notice';
import type { BoxKind, BoxOutcome, ChangeOutcome, PlayerActions, PlayerState, SaveOutcome, UnsavedTest } from '../types/player';
import type { DeviceSettings, Settings, SettingsPatch } from '../types/settings';
import type { TestInput } from '../types/test';

type AccountView = Omit<PlayerState, 'signInStatus' | keyof DeviceSettings | 'deletion' | 'deleteUnanswered' | 'unsaved' | 'resending' | 'notice'>;

type Change = (me: Me) => Me;

type TabEvent = { kind: 'signInStarted' } | { kind: 'signInDone'; sub: string | null } | { kind: 'signedOut' } | { kind: 'deleted'; sub: string } | { kind: 'accountChanged' };

const DEVICE_PREFIX = 'typurr:';
const COOKIE_LOCK = 'typurr:cookie';
const AFTER_ANY_SIGN_IN: LockOptions = { mode: 'shared' };
const NEVER_DURING_SIGN_IN: LockOptions = { mode: 'shared', ifAvailable: true };
const REFRESH_AFTER_MS = 60_000;
const DELETE_OVER_MS = 30_000;
const GUEST = null;
const UNREAD = 0;

const desktop = window.matchMedia(DESKTOP_QUERY);
const tabs = openTabs();

let session = 0;
let cookieRenewals = 0;
let confirmed: Me | null = null;
let pending: Change[] = [];
let queue: Promise<unknown> = Promise.resolve();
let boxRequestIds: Partial<Record<BoxKind, string>> = {};
let readAt = UNREAD;
let deleteOverAt = 0;
let noticeId = 0;
let displaced: { by: number; notice: Notice } | null = null;
let boxReveals = 0;
let unrevealedCat: string | null = null;
const awaitingLanding: (() => void)[] = [];
const answersSent = new Map<string, Promise<SaveOutcome>>();

function openTabs(): BroadcastChannel | null {
  try {
    return new BroadcastChannel('typurr');
  } catch {
    return null;
  }
}

function withDefaults(chosen: Partial<Settings>): Settings {
  return { ...SETTING_DEFAULTS, defaultTest: desktop.matches ? DESKTOP_DEFAULT_TEST : PHONE_DEFAULT_TEST, ...chosen };
}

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

function guestView(): AccountView {
  return {
    auth: 'signedOut',
    sub: null,
    name: null,
    email: null,
    challengeName: null,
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
    challengeNews: [],
    challengeTurns: 0,
  };
}

function writeDeviceSetting(key: keyof DeviceSettings, value: DeviceSettings[keyof DeviceSettings]): void {
  try {
    if (value === DEVICE_SETTING_DEFAULTS[key]) localStorage.removeItem(DEVICE_PREFIX + key);
    else localStorage.setItem(DEVICE_PREFIX + key, String(value));
  } catch {
    return;
  }
}

function accountView(me: Me, current: PlayerState): AccountView {
  const catsNotMet = CAST.length - me.cats.length;
  return {
    ...me,
    auth: 'signedIn',
    profile: me.profile ?? me.worn,
    settings: me.settings === current.chosenSettings ? current.settings : withDefaults(me.settings),
    chosenSettings: me.settings,
    startersLeft: Math.min(me.startersLeft, catsNotMet),
  };
}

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

function show(): void {
  if (!confirmed) return;
  const me = pending.reduce((account, apply) => apply(account), confirmed);
  usePlayer.setState((state) => accountView(unrevealedCat === null ? me : beforeBox(me, unrevealedCat), state));
}

function endSession(): void {
  session++;
  confirmed = null;
  pending = [];
  queue = Promise.resolve();
  deleteOverAt = 0;
  unrevealedCat = null;
}

function land(me: Me | null, notice: NoticeKind | null = null): void {
  const { sub: shown } = usePlayer.getState();
  const switched = me !== null && shown !== null && me.sub !== shown;
  const raised = switched ? 'accountSwitched' : notice;
  endSession();
  if (me?.sub !== shown) boxRequestIds = {};
  confirmed = me;
  usePlayer.setState((state) => ({
    ...(me ? accountView(me, state) : guestView()),
    signInStatus: 'idle',
    deletion: 'none',
    deleteUnanswered: false,
    resending: false,
    notice: raised && { kind: raised, id: ++noticeId },
  }));
  for (const resume of awaitingLanding.splice(0)) resume();
  readWhenDue();
}

function nextLanding(): Promise<void> {
  return new Promise((resume) => awaitingLanding.push(resume));
}

function dropUnsavedOf(sub: string): void {
  usePlayer.setState((state) => ({ unsaved: state.unsaved.filter((test) => test.sub !== sub) }));
}

function accountGone(sub: string, askedIn: number): void {
  dropUnsavedOf(sub);
  tabs?.postMessage({ kind: 'deleted', sub } satisfies TabEvent);
  if (askedIn === session) land(GUEST, 'accountGone');
  if (usePlayer.getState().auth === 'signedOut') usePlayer.setState({ deletion: 'gone' });
}

function updateMe(update: Change): void {
  if (!confirmed) return;
  confirmed = update(confirmed);
  show();
}

function raiseChangeFailed(): void {
  const { notice: earlier } = usePlayer.getState();
  const raised: Notice = { kind: 'changeFailed', id: ++noticeId };
  displaced = earlier && { by: raised.id, notice: earlier };
  usePlayer.setState({ notice: raised });
}

async function call<T>(path: string, options?: RequestOptions): Promise<T> {
  const askedIn = session;
  const renewalsWhenSent = cookieRenewals;
  try {
    return await api<T>(path, options, confirmed?.sub);
  } catch (err) {
    const cookieRefused = err instanceof ApiError && (err.status === 401 || err.status === 412);
    if (cookieRefused && askedIn === session && confirmed) {
      const sentWithOldCookie = renewalsWhenSent !== cookieRenewals;
      if (sentWithOldCookie) return call(path, options);
      const switchedElsewhere = err.status === 412;
      if (switchedElsewhere) void landWhoIsSignedIn();
      else if (usePlayer.getState().deleteUnanswered) accountGone(confirmed.sub, askedIn);
      else land(GUEST, 'sessionEnded');
    }
    throw err;
  }
}

function inTurn<T>(askedIn: number, send: () => Promise<T>): Promise<T> {
  const turn = queue.then(() => {
    if (askedIn !== session) throw new Error('The session changed');
    return send();
  });
  queue = turn.catch(() => undefined);
  return turn;
}

function sendTwice<T>(askedIn: number, send: () => Promise<T>): Promise<T> {
  return send().catch((err: unknown) => (isNetworkDrop(err) && askedIn === session ? send() : Promise.reject(err)));
}

function write<T>(askedIn: number, path: string, options: RequestOptions): Promise<T> {
  const tellTabs = (): void => tabs?.postMessage({ kind: 'accountChanged' } satisfies TabEvent);
  return inTurn(askedIn, () =>
    sendTwice(askedIn, () => call<T>(path, options)).then(
      (answer) => {
        tellTabs();
        return answer;
      },
      (err: unknown) => {
        if (askedIn === session) readAt = UNREAD;
        if (mayHaveLanded(err)) tellTabs();
        throw err;
      },
    ),
  );
}

async function withCookieLock<T>(options: LockOptions, send: (cookieFree: boolean) => Promise<T>): Promise<T> {
  if (!('locks' in navigator)) return send(true);
  let sent = false;
  try {
    return await navigator.locks.request(COOKIE_LOCK, options, (lock) => {
      sent = true;
      return send(lock !== null);
    });
  } catch (err) {
    const lockRefused = !sent;
    if (lockRefused) return send(true);
    throw err;
  }
}

async function refresh(): Promise<boolean> {
  const askedIn = session;
  const askedAt = performance.now();
  readAt = Date.now();
  let me: Me;
  try {
    me = await inTurn(askedIn, () => call<Me>('/api/me'));
  } catch {
    if (askedIn === session) readAt = UNREAD;
    return false;
  }
  if (askedIn !== session) return false;
  if (confirmed?.sub !== me.sub) {
    land(me);
    return false;
  }
  updateMe(() => me);
  if (askedAt < deleteOverAt) readAt = UNREAD;
  else usePlayer.setState({ deleteUnanswered: false });
  return true;
}

function readWhenDue(): void {
  const sinceRead = Date.now() - readAt;
  const clockSetBack = sinceRead < -REFRESH_AFTER_MS;
  const due = sinceRead > REFRESH_AFTER_MS || clockSetBack;
  if (document.visibilityState === 'visible' && confirmed && due) void refresh();
}

async function landWhoIsSignedIn(): Promise<void> {
  endSession();
  const askedIn = session;
  readAt = Date.now();
  const me = await inTurn(askedIn, () => sendTwice(askedIn, () => api<Me>('/api/me'))).catch(() => GUEST);
  if (askedIn !== session) return;
  const signedOut = me === GUEST && usePlayer.getState().sub !== null;
  land(me, signedOut ? 'sessionEnded' : null);
}

async function follow(sub: string): Promise<void> {
  if (usePlayer.getState().deleteUnanswered) land(GUEST);
  if (confirmed?.sub === sub) {
    cookieRenewals++;
    await refresh();
    return;
  }
  await landWhoIsSignedIn();
}

async function signInDone(sub: string | null): Promise<void> {
  const openedHere = usePlayer.getState().signInStatus === 'waiting';
  if (sub === null) {
    if (openedHere) usePlayer.setState({ signInStatus: 'failed' });
    return;
  }
  if (!openedHere) return follow(sub);
  usePlayer.setState({ signInStatus: 'signingIn' });
  await follow(sub);
  usePlayer.setState({ signInStatus: confirmed?.sub === sub ? 'idle' : 'failed' });
}

export function signInSettled(): Promise<void> {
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

async function sendDelete(askedIn: number): Promise<void> {
  try {
    await call('/api/account', { method: 'DELETE', body: {} });
  } catch (err) {
    if (mayHaveLanded(err) && askedIn === session) {
      deleteOverAt = performance.now() + DELETE_OVER_MS;
      usePlayer.setState({ deleteUnanswered: true });
    }
    throw err;
  }
}

function cookieCleared(): void {
  if (usePlayer.getState().auth !== 'signedOut') {
    land(GUEST);
    return;
  }
  endSession();
  usePlayer.setState((state) => (state.notice?.kind === 'signOutFailed' ? { notice: null } : state));
}

async function sendSignOut(options: LockOptions): Promise<void> {
  try {
    await withCookieLock(options, async (cookieFree) => {
      if (!cookieFree) throw new Error('The cookie is changing');
      await sendTwice(session, () => api('/api/auth/sign-out', { method: 'POST', body: {} }));
      cookieCleared();
      tabs?.postMessage({ kind: 'signedOut' } satisfies TabEvent);
    });
  } catch {
    usePlayer.setState((state) => {
      if (state.auth !== 'signedOut') return state;
      const lastTry = state.notice?.kind === 'signOutFailed' ? state.notice : null;
      return { notice: { kind: 'signOutFailed', id: lastTry ? lastTry.id : ++noticeId } };
    });
  }
}

async function readAfterChanges(): Promise<void> {
  while (pending.length > 0) await queue;
  readWhenDue();
}

function onScreen(): string {
  const { chosenSettings, ...account } = usePlayer.getState();
  return JSON.stringify([account, choicesOf(chosenSettings)]);
}

async function change(apply: Change, path: string, body: object): Promise<ChangeOutcome> {
  const askedIn = session;
  if (!confirmed) return { ok: false, reason: 'stale' };
  pending = [...pending, apply];
  show();
  try {
    await write(askedIn, path, { method: 'PUT', body });
  } catch (err) {
    if (askedIn !== session) return { ok: false, reason: 'stale' };
    const before = onScreen();
    pending = pending.filter((item) => item !== apply);
    show();
    const replaced = onScreen() === before;
    void readAfterChanges();
    if (replaced) return { ok: false, reason: 'replaced' };
    raiseChangeFailed();
    return { ok: false, reason: err instanceof ApiError && err.status === 400 ? 'refused' : 'failed' };
  }
  if (askedIn !== session) return { ok: false, reason: 'stale' };
  pending = pending.filter((item) => item !== apply);
  updateMe(apply);
  return { ok: true };
}

function seatCats(cats: OwnedCat[], out: readonly string[]): OwnedCat[] {
  return cats.map((cat) => {
    const index = out.indexOf(cat.id);
    return { ...cat, out: index >= 0 ? index + 1 : null };
  });
}

function withSettings(settings: Partial<Settings>, patch: SettingsPatch): Partial<Settings> {
  return Object.fromEntries(Object.entries({ ...settings, ...patch }).filter(([, value]) => value !== null));
}

function guestResult(input: TestInput): SaveOutcome {
  const record = { ...testNumbers(input), best: false };
  return { ok: true, saved: { record, earned: 0, beforeFirstCat: false, kibble: 0, earnsLeftToday: 0, previousBest: null }, challenge: null };
}

async function saveToAccount(input: TestInput, answer: ChallengeAnswer | undefined, typist: Me): Promise<SaveOutcome> {
  const askedIn = session;
  const body = { test: input, timeZone: deviceTimeZone(), challenge: answer };
  let save: SaveTestResult;
  try {
    save = await write<SaveTestResult>(askedIn, '/api/tests', { method: 'POST', body });
  } catch (err) {
    const refusedBySchema = err instanceof ApiError && err.status === 400;
    if (refusedBySchema) return { ok: false, reason: 'refused' };
    return { ok: false, reason: askedIn === session ? 'failed' : 'stale' };
  }
  const { result, kibble, earnsLeftToday, challenge } = save;
  if (result.status === 'refused') return { ok: false, reason: 'refused' };
  const { wpm, raw, accuracy, best } = result;
  const current = askedIn === session ? confirmed : null;
  const { cats, bests, kibble: before } = current ?? typist;
  const earned = result.earnSlot === null ? 0 : KIBBLE_PER_TEST;
  if (current && result.status === 'saved') {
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
  const maybeCountedAlready = result.status === 'duplicate';
  const changedElsewhere = kibble !== before + earned || (catless && earned > 0);
  const behind = !current || maybeCountedAlready || changedElsewhere || answer !== undefined;
  if (behind && confirmed?.sub === typist.sub) void refresh();
  const record = { wpm, raw, accuracy, best };
  const beforeFirstCat = catless && earned === 0;
  const saved = { record, earned, beforeFirstCat, kibble, earnsLeftToday, previousBest: bestFor(bests, input) };
  return { ok: true, saved, challenge };
}

async function sendBox(kind: BoxKind, requestId: string): Promise<BoxOutcome> {
  const askedIn = session;
  if (!confirmed) return { ok: false, reason: 'stale' };
  let box: BoxResult;
  try {
    box = await write<BoxResult>(askedIn, '/api/boxes', { method: 'POST', body: { requestId, kind } });
  } catch (err) {
    if (askedIn !== session) return { ok: false, reason: 'stale' };
    if (!(err instanceof ApiError && err.status === 409)) return { ok: false, reason: 'failed' };
    const balance: unknown = err.body && typeof err.body === 'object' ? Reflect.get(err.body, 'kibble') : null;
    const noBoxLeft = typeof balance !== 'number';
    if (noBoxLeft) {
      await refresh();
      return { ok: false, reason: askedIn === session ? 'failed' : 'stale' };
    }
    updateMe((me) => ({ ...me, kibble: balance }));
    void refresh();
    return { ok: false, reason: 'short' };
  }
  if (askedIn !== session || !confirmed) return { ok: false, reason: 'stale' };
  if (boxRequestIds[kind] === requestId) delete boxRequestIds[kind];
  const { cats, kibble, startersLeft } = confirmed;
  const isNew = !cats.some((cat) => cat.id === box.cat.id);
  if (boxReveals > 0 && isNew) unrevealedCat = box.cat.id;
  updateMe((me) => ({
    ...me,
    kibble: box.kibble,
    worn: box.worn,
    cats: isNew ? [...me.cats, box.cat] : me.cats,
    startersLeft: isNew && kind === 'starter' ? me.startersLeft - 1 : me.startersLeft,
  }));
  const seated = cats.filter((cat) => cat.out !== null).length;
  const nextSeat = seated < SEATS ? seated + 1 : null;
  const nextStarter = kind === 'starter' ? STARTER_BOXES - startersLeft + 1 : null;
  const spent = isNew && kind === 'shop' ? BOX_COST : 0;
  const changedElsewhere = (isNew && (box.cat.out !== nextSeat || box.cat.starterSlot !== nextStarter)) || box.kibble !== kibble - spent;
  if (changedElsewhere) void refresh();
  return { ok: true, cat: box.cat };
}

export const usePlayer = create<PlayerState & PlayerActions>()((set, get) => ({
  ...guestView(),
  auth: 'loading',
  signInStatus: 'idle',
  deletion: 'none',
  deleteUnanswered: false,
  ...readDeviceSettings(),
  unsaved: [],
  resending: false,
  notice: null,

  connect: start,

  typeAsGuest: () => land(GUEST),

  saveTest: async (input, answer) => {
    if (!isPlausible(input)) return { ok: false, reason: 'refused' };
    if (confirmed) {
      const save = saveToAccount(input, answer, confirmed);
      if (answer) answersSent.set(answeredId(answer), save);
      return save;
    }
    const betweenSessions = get().auth === 'signedIn';
    return betweenSessions ? { ok: false, reason: 'stale' } : guestResult(input);
  },

  keepUnsaved: (test) => set((state) => ({ unsaved: [...state.unsaved, test] })),

  resendUnsaved: async () => {
    const askedIn = session;
    set({ resending: true });
    for (const test of unsavedHere(get())) {
      const outcome = await get().saveTest(test.input, test.answer);
      const answered = outcome.ok || outcome.reason === 'refused';
      if (answered) set((state) => ({ unsaved: state.unsaved.filter((kept) => kept !== test) }));
      if (askedIn !== session) return;
      if (!answered) break;
    }
    set({ resending: false });
  },

  openBox: async (kind) => {
    const requestId = boxRequestIds[kind] ?? crypto.randomUUID();
    boxRequestIds[kind] = requestId;
    let outcome = await sendBox(kind, requestId);
    while (!outcome.ok && outcome.reason === 'stale' && boxRequestIds[kind] === requestId) {
      if (confirmed) outcome = await sendBox(kind, requestId);
      else await nextLanding();
    }
    return outcome;
  },

  claimGift: async (id) => {
    const askedIn = session;
    if (!confirmed) return { ok: false, reason: 'stale' };
    let claim: GiftClaim;
    try {
      claim = await write<GiftClaim>(askedIn, `/api/gifts/${id}/claim`, { method: 'POST', body: {} });
    } catch (err) {
      if (askedIn !== session) return { ok: false, reason: 'stale' };
      const giftGone = err instanceof ApiError && err.status === 404;
      if (giftGone) await refresh();
      return { ok: false, reason: askedIn === session ? 'failed' : 'stale' };
    }
    if (askedIn !== session || !confirmed) return { ok: false, reason: 'stale' };
    const changedElsewhere = claim.kibble !== confirmed.kibble + claim.gift.amount;
    updateMe((me) => ({ ...me, kibble: claim.kibble, gifts: me.gifts.filter((gift) => gift.id !== id) }));
    if (changedElsewhere) void refresh();
    return { ok: true, gift: claim.gift };
  },

  makeLink: async (test) => {
    const askedIn = session;
    if (!confirmed) return { ok: false, reason: 'stale' };
    try {
      const { id } = await write<ChallengeLink>(askedIn, '/api/challenges', { method: 'POST', body: test });
      return askedIn === session ? { ok: true, id } : { ok: false, reason: 'stale' };
    } catch {
      return { ok: false, reason: askedIn === session ? 'failed' : 'stale' };
    }
  },

  setChallengeName: (name) => change((me) => ({ ...me, challengeName: name }), '/api/me/challenge-name', { name }),

  wear: (catId) => change((me) => ({ ...me, worn: catId }), '/api/me/worn', { catId }),

  setProfile: (catId) => change((me) => ({ ...me, profile: catId }), '/api/me/profile', { catId }),

  setOut: (catIds) => change((me) => ({ ...me, cats: seatCats(me.cats, catIds) }), '/api/me/out', { out: catIds }),

  setSettings: (patch) => change((me) => ({ ...me, settings: withSettings(me.settings, patch) }), '/api/me/settings', { settings: patch }),

  markSeen: async (challengeId) => {
    const askedIn = session;
    if (!confirmed) return;
    const seen: Change = (me) => ({ ...me, challengeNews: me.challengeNews.filter((news) => news.id !== challengeId) });
    pending = [...pending, seen];
    show();
    await write(askedIn, `/api/challenges/${challengeId}/seen`, { method: 'PUT', body: {} }).catch(() => undefined);
    if (askedIn !== session) return;
    pending = pending.filter((item) => item !== seen);
    updateMe(seen);
  },

  countTurns: (sub, turns) => {
    if (confirmed?.sub === sub && confirmed.challengeTurns !== turns) updateMe((me) => ({ ...me, challengeTurns: turns }));
  },

  setDeviceSetting: (key, value) => {
    set((state) => ({ ...state, [key]: value }));
    writeDeviceSetting(key, value);
  },

  signIn: () => {
    const status = get().signInStatus;
    if (status === 'waiting' || status === 'signingIn') return;
    if (!tabs || !openSignInWindow()) {
      set({ signInStatus: 'failed' });
      return;
    }
    set({ signInStatus: 'waiting' });
    watchFocusDuringSignIn(
      () => get().signInStatus === 'waiting',
      () => set({ signInStatus: 'failed' }),
    );
    tabs.postMessage({ kind: 'signInStarted' } satisfies TabEvent);
    void withCookieLock({ mode: 'exclusive' }, async () => {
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
    if (get().auth !== 'signedIn') return;
    land(GUEST);
    tabs?.postMessage({ kind: 'signedOut' } satisfies TabEvent);
    await sendSignOut(AFTER_ANY_SIGN_IN);
  },

  retrySignOut: async () => {
    set(({ notice }) => ({ notice: notice && { ...notice, retrying: true } }));
    await sendSignOut(NEVER_DURING_SIGN_IN);
  },

  deleteAccount: async () => {
    const askedIn = session;
    if (!confirmed) return;
    const { sub } = confirmed;
    set({ deletion: 'working' });
    try {
      await withCookieLock(NEVER_DURING_SIGN_IN, async (cookieFree) => {
        if (!cookieFree) throw new Error('The cookie is changing');
        if (!(await refresh())) throw new Error('The account is out of reach');
        await inTurn(askedIn, () => sendTwice(askedIn, () => sendDelete(askedIn)));
        if (askedIn === session) tabs?.postMessage({ kind: 'signedOut' } satisfies TabEvent);
      });
    } catch {
      if (askedIn !== session) return;
      set({ deletion: 'none' });
      if (!get().deleteUnanswered) return;
      readAt = UNREAD;
      window.setTimeout(() => {
        if (askedIn !== session) return;
        readAt = UNREAD;
        readWhenDue();
      }, DELETE_OVER_MS);
      tabs?.postMessage({ kind: 'accountChanged' } satisfies TabEvent);
      return;
    }
    accountGone(sub, askedIn);
  },

  checkAccount: async () => {
    const askedIn = session;
    while (askedIn === session && (await refresh())) {
      if (!get().deleteUnanswered) return true;
      await new Promise((resume) => setTimeout(resume, deleteOverAt - performance.now()));
    }
    return false;
  },

  download: async () => {
    const askedIn = session;
    if (!confirmed) return { ok: false, reason: 'stale' };
    const { sub } = confirmed;
    try {
      const file = await inTurn(askedIn, () => call<AccountFile>('/api/account/export'));
      if (askedIn !== session) return { ok: false, reason: 'stale' };
      if (file.account.sub !== sub) {
        void landWhoIsSignedIn();
        return { ok: false, reason: 'stale' };
      }
      return { ok: true, name: saveFile(file) };
    } catch (err) {
      if (askedIn !== session) return { ok: false, reason: 'stale' };
      return { ok: false, reason: err instanceof ApiError && err.status === 429 ? 'limited' : 'failed' };
    }
  },

  dismissNotice: (id) => set((state) => (state.notice?.id === id ? { notice: null } : state)),

  claimNotice: (id) =>
    set((state) => {
      if (state.notice?.id !== id) return state;
      return { notice: displaced?.by === id ? displaced.notice : null };
    }),
}));

export function unsavedHere({ unsaved, sub }: PlayerState): UnsavedTest[] {
  return unsaved.filter((test) => test.sub === sub);
}

export function holdBoxCats(): () => void {
  boxReveals++;
  return () => {
    boxReveals--;
    if (boxReveals === 0) showBoxCat();
  };
}

export function showBoxCat(): void {
  if (unrevealedCat === null) return;
  unrevealedCat = null;
  show();
}

export function readNewDay(): void {
  if (confirmed && readAt !== UNREAD && localDay(new Date(readAt)) !== localDay(new Date())) void refresh();
}

export function answeredId(answer: ChallengeAnswer): string {
  return 'id' in answer ? answer.id : answer.rematchOf;
}

export async function answerSettled(challengeId: string): Promise<void> {
  await answersSent.get(challengeId);
}

export async function readAccount<T>(path: string): Promise<T> {
  const { sub } = usePlayer.getState();
  for (;;) {
    const askedIn = session;
    if (confirmed || sub === null) {
      try {
        const answer = await call<T>(path);
        if (askedIn === session) return answer;
      } catch (err) {
        if (askedIn === session) throw err;
      }
    }
    if (askedIn === session) await nextLanding();
    if (usePlayer.getState().sub !== sub) return new Promise<T>(() => {});
  }
}

async function start(): Promise<void> {
  const askedIn = session;
  readAt = Date.now();
  try {
    const me = await api<Me>('/api/me');
    if (askedIn === session) land(me);
  } catch (err) {
    if (askedIn !== session) return;
    if (err instanceof ApiError && err.status === 401) land(GUEST);
    else usePlayer.setState({ auth: 'unreachable' });
  }
}

const firstRead = start();

desktop.addEventListener('change', () => usePlayer.setState((state) => ({ settings: withDefaults(state.chosenSettings) })));

window.addEventListener('storage', () => usePlayer.setState(readDeviceSettings()));

tabs?.addEventListener('message', (event: MessageEvent<TabEvent>) => {
  void firstRead.then(() => {
    if (event.data.kind === 'signInStarted') {
      const { signInStatus, cancelSignIn } = usePlayer.getState();
      return signInStatus === 'waiting' ? cancelSignIn() : undefined;
    }
    if (event.data.kind === 'signInDone') return signInDone(event.data.sub);
    if (event.data.kind === 'accountChanged') {
      readAt = UNREAD;
      return readWhenDue();
    }
    if (event.data.kind === 'deleted') {
      dropUnsavedOf(event.data.sub);
      return confirmed?.sub === event.data.sub ? land(GUEST) : undefined;
    }
    cookieCleared();
  });
});

document.addEventListener('visibilitychange', readWhenDue);

window.addEventListener('focus', () => window.setTimeout(readWhenDue, PRESS_OVER_MS));

window.addEventListener('pagehide', (event) => {
  if (event.persisted) readAt = UNREAD;
});

window.addEventListener('pageshow', (event) => {
  const readSinceRestore = readAt !== UNREAD;
  if (!event.persisted || readSinceRestore) return;
  const { auth } = usePlayer.getState();
  const accountUnknown = auth === 'loading' || auth === 'unreachable';
  void (accountUnknown ? start() : refresh());
});
