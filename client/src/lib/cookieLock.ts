const COOKIE_LOCK = 'typurr:cookie';

export const AFTER_ANY_SIGN_IN: LockOptions = { mode: 'shared' };
export const NEVER_DURING_SIGN_IN: LockOptions = { mode: 'shared', ifAvailable: true };

export async function withCookieLock<T>(options: LockOptions, send: (cookieFree: boolean) => Promise<T>): Promise<T> {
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
