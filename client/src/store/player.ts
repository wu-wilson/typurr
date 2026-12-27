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

type AccountView = Omit<PlayerState, 'signInStatus' | keyof DeviceSettings | 'unsaved' | 'resending' | 'notice'>;

type Change = (me: Me) => Me;

interface PendingChange {
  apply: Change;
  sets: string;
}

type TabEvent = { kind: 'signInStarted' } | { kind: 'signInDone'; sub: string | null } | { kind: 'signedOut' } | { kind: 'accountChanged' };

const DEVICE_PREFIX = 'typurr:';

const COOKIE_LOCK = 'typurr:cookie';

const REFRESH_AFTER_MS = 10 * 60_000;

const desktop = window.matchMedia(DESKTOP_QUERY);
const tabs = openTabs();

let session = 0;
let renewals = 0;
let confirmed: Me | null = null;
let pending: PendingChange[] = [];
let queue: Promise<unknown> = Promise.resolve();
let boxKeys: Partial<Record<'starter' | 'shop', string>> = {};
let readAt = 0;
let noticeId = 0;
let displaced: { by: number; notice: Notice } | null = null;
let boxReveals = 0;
let unrevealed: string | null = null;
const waiting: (() => void)[] = [];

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
    startersLeft: Math.min(me.startersLeft, CAST.length - me.cats.length),
    earnsLeftToday: me.earnsLeftToday,
    bests: me.bests,
    testCount: me.testCount,
    timeTypedMs: me.timeTypedMs,
    gifts: me.gifts,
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
  const me = pending.reduce((account, { apply }) => apply(account), confirmed);
  usePlayer.setState((state) => accountView(unrevealed === null ? me : beforeBox(me, unrevealed), state));
}

function endSession(): void {
  session++;
  confirmed = null;
  pending = [];
  queue = Promise.resolve();
  boxKeys = {};
  unrevealed = null;
}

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
  readWhenDue();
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
  const asked = session;
  const renewed = renewals;
  try {
    return await api<T>(path, options);
  } catch (err) {
    if (err instanceof ApiError && err.status === 401 && asked === session && confirmed) {
      if (renewed !== renewals) return call(path, options);
      land(null, 'sessionEnded');
    }
    throw err;
  }
}

function inTurn<T>(asked: number, send: () => Promise<T>): Promise<T> {
  const turn = queue.then(() => {
    if (asked !== session) throw new Error('The session changed');
    return send();
  });
  queue = turn.catch(() => undefined);
  return turn;
}

function sendTwice<T>(asked: number, send: () => Promise<T>): Promise<T> {
  return send().catch((err: unknown) => (err instanceof TypeError && asked === session ? send() : Promise.reject(err)));
}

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
        if (!(err instanceof ApiError)) tellTabs();
        throw err;
      },
    ),
  );
}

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
    return send(true);
  }
}

async function refresh(): Promise<void> {
  const asked = session;
  readAt = Date.now();
  let me: Me;
  try {
    me = await inTurn(asked, () => call<Me>('/api/me'));
  } catch {
    if (asked === session) readAt = 0;
    return;
  }
  if (asked !== session) return;
  if (confirmed?.sub === me.sub) updateMe(() => me);
  else land(me);
}

function readWhenDue(): void {
  if (document.visibilityState === 'visible' && confirmed && Math.abs(Date.now() - readAt) > REFRESH_AFTER_MS) void refresh();
}

async function follow(sub: string): Promise<void> {
  if (confirmed?.sub === sub) {
    renewals++;
    return refresh();
  }
  endSession();
  const asked = session;
  readAt = Date.now();
  const me = await inTurn(asked, () => sendTwice(asked, () => api<Me>('/api/me'))).catch(() => null);
  if (asked === session) land(me);
}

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

async function goneAnyway(asked: number, err: unknown): Promise<void> {
  if (err instanceof ApiError) throw err;
  const gone = await api('/api/me').then(
    () => false,
    (again: unknown) => again instanceof ApiError && again.status === 401,
  );
  if (!gone || asked !== session) throw err;
}

function cookieCleared(): void {
  if (usePlayer.getState().auth !== 'signedOut') {
    land(null);
    return;
  }
  endSession();
  usePlayer.setState((state) => (state.notice?.kind === 'signOutFailed' ? { notice: null } : state));
}

async function sendSignOut(options: LockOptions): Promise<void> {
  try {
    await withCookieLock(options, async (locked) => {
      if (!locked) throw new Error('The cookie is changing');
      await sendTwice(session, () => api('/api/auth/sign-out', { method: 'POST', body: {} }));
      cookieCleared();
      tabs?.postMessage({ kind: 'signedOut' } satisfies TabEvent);
    });
  } catch {
    usePlayer.setState((state) => {
      if (state.auth !== 'signedOut') return state;
      return { notice: { kind: 'signOutFailed', id: state.notice?.kind === 'signOutFailed' ? state.notice.id : ++noticeId } };
    });
  }
}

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

function seatCats(cats: OwnedCat[], out: readonly string[]): OwnedCat[] {
  return cats.map((cat) => {
    const index = out.indexOf(cat.id);
    return { ...cat, out: index >= 0 ? index + 1 : null };
  });
}

function withSetting<K extends keyof Settings>(settings: Partial<Settings>, key: K, value: Settings[K] | null): Partial<Settings> {
  const next = { ...settings };
  if (value === null) delete next[key];
  else next[key] = value;
  return next;
}

function guestResult(input: TestInput): SaveOutcome {
  const record = { ...testNumbers(input), best: false };
  return { ok: true, saved: { record, earned: 0, beforeFirstCat: false, kibble: 0, earnsLeftToday: 0, previousBest: null } };
}

async function saveToAccount(input: TestInput): Promise<SaveOutcome> {
  const asked = session;
  const body = { test: input, timeZone: deviceTimeZone() };
  let answer: SaveTestResult;
  try {
    answer = await write<SaveTestResult>(asked, '/api/tests', { method: 'POST', body });
  } catch (err) {
    if (asked !== session) return { ok: false, reason: 'stale' };
    if (err instanceof ApiError && err.status === 400) return { ok: false, reason: 'refused' };
    return { ok: false, reason: 'failed' };
  }
  if (asked !== session || !confirmed) return { ok: false, reason: 'stale' };
  const { result, kibble, earnsLeftToday } = answer;
  if (result.status === 'refused') return { ok: false, reason: 'refused' };
  const { wpm, raw, accuracy, best } = result;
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
  if (result.status === 'duplicate' || kibble !== before + earned || (catless && earned > 0)) void refresh();
  const record = { wpm, raw, accuracy, best };
  const beforeFirstCat = catless && earned === 0;
  const saved = { record, earned, beforeFirstCat, kibble, earnsLeftToday, previousBest: bestFor(bests, input) };
  return { ok: true, saved };
}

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
    return get().auth === 'signedIn' ? { ok: false, reason: 'stale' } : guestResult(input);
  },

  keepUnsaved: (input) => set((state) => ({ unsaved: [...state.unsaved, input] })),

  resendUnsaved: async () => {
    const asked = session;
    set({ resending: true });
    for (const input of get().unsaved) {
      const outcome = await get().saveTest(input);
      if (asked !== session) return;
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
        void refresh();
        return { ok: false, reason: 'short' };
      }
      await refresh();
      return { ok: false, reason: asked === session ? 'failed' : 'stale' };
    }
    if (asked !== session || !confirmed) return { ok: false, reason: 'stale' };
    if (boxKeys[kind] === requestId) delete boxKeys[kind];
    const { cats, kibble, startersLeft } = confirmed;
    const isNew = !cats.some((cat) => cat.id === box.cat.id);
    if (boxReveals > 0 && isNew) unrevealed = box.cat.id;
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
      if (err instanceof ApiError && err.status === 404) await refresh();
      return { ok: false, reason: asked === session ? 'failed' : 'stale' };
    }
    if (asked !== session || !confirmed) return { ok: false, reason: 'stale' };
    const expected = confirmed.kibble + claim.gift.amount;
    updateMe((me) => ({ ...me, kibble: claim.kibble, gifts: me.gifts.filter((gift) => gift.id !== id) }));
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
    }
  },

  signIn: () => {
    const status = get().signInStatus;
    if (status === 'waiting' || status === 'signingIn') return;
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
    land(null);
    tabs?.postMessage({ kind: 'signedOut' } satisfies TabEvent);
    await sendSignOut({ mode: 'shared' });
  },

  retrySignOut: async () => {
    set(({ notice }) => ({ notice: notice && { ...notice, retrying: true } }));
    await sendSignOut({ mode: 'shared', ifAvailable: true });
  },

  deleteAccount: async () => {
    const asked = session;
    if (!confirmed) return { ok: false, reason: 'stale' };
    try {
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
    return get().auth === 'signedOut' ? { ok: true } : { ok: false, reason: 'stale' };
  },

  download: async () => {
    const asked = session;
    if (!confirmed) return { ok: false, reason: 'stale' };
    try {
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

export function holdBoxCats(): () => void {
  boxReveals++;
  return () => {
    boxReveals--;
    if (boxReveals === 0) showBoxCat();
  };
}

export function showBoxCat(): void {
  if (unrevealed === null) return;
  unrevealed = null;
  show();
}

export function readNewDay(): void {
  if (confirmed && readAt !== 0 && localDay(new Date(readAt)) !== localDay(new Date())) void refresh();
}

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
    if (usePlayer.getState().sub !== sub) return new Promise<T>(() => {});
  }
}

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

const starting = start();

desktop.addEventListener('change', () => usePlayer.setState((state) => ({ settings: withDefaults(state.chosenSettings) })));

window.addEventListener('storage', () => usePlayer.setState(readDeviceSettings()));

tabs?.addEventListener('message', (event: MessageEvent<TabEvent>) => {
  void starting.then(() => {
    if (event.data.kind === 'signInStarted') {
      const { signInStatus, cancelSignIn } = usePlayer.getState();
      return signInStatus === 'waiting' ? cancelSignIn() : undefined;
    }
    if (event.data.kind === 'signInDone') return signInDone(event.data.sub);
    if (event.data.kind === 'accountChanged') {
      readAt = 0;
      return readWhenDue();
    }
    cookieCleared();
  });
});

document.addEventListener('visibilitychange', readWhenDue);

window.addEventListener('pagehide', (event) => {
  if (event.persisted) readAt = 0;
});

window.addEventListener('pageshow', (event) => {
  if (!event.persisted || readAt !== 0) return;
  const { auth } = usePlayer.getState();
  void (auth === 'loading' || auth === 'unreachable' ? start() : refresh());
});
