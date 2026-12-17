import { usePlayer } from '../store/player';

import { API_TIMEOUT_MS, GOOGLE_CLIENT_ID } from '../constants/config';

/** The parts of Google Identity Services Typurr uses. */
interface GoogleIdentity {
  initialize: (config: {
    client_id: string;
    callback: (response: { credential: string }) => void;
    auto_select: boolean;
    ux_mode: 'popup';
  }) => void;
  renderButton: (
    parent: HTMLElement,
    options: {
      type: 'standard';
      theme: 'outline';
      size: 'large';
      text: 'continue_with';
      shape: 'rectangular';
      logo_alignment: 'left';
      width: number;
      locale: string;
      click_listener: () => void;
    },
  ) => void;
}

declare global {
  interface Window {
    google?: { accounts: { id: GoogleIdentity } };
  }
}

const SCRIPT_URL = 'https://accounts.google.com/gsi/client';

/** Google's button is 200 to 400 px wide. */
const BUTTON_WIDTH = { min: 200, max: 400 };

/** How long after this window gets focus back a credential may still arrive before the sign in counts as unfinished. */
const FOCUS_GRACE_MS = 1500;

/** How long Google's window may stay open before the sign in counts as unfinished. */
const WAIT_LIMIT_MS = 3 * 60_000;

const POLL_MS = 500;

let loading: Promise<GoogleIdentity> | null = null;
let watcher: number | undefined;

/**
 * Loads Google's script once and initializes it with One Tap off, so nothing calls `prompt` or signs in alone.
 * @returns Google's sign in. It rejects when the load fails, outlasts `API_TIMEOUT_MS` or brings a page without Google's
 *   sign in, as a captive portal's would, and the next call tries again
 */
function loadGoogle(): Promise<GoogleIdentity> {
  loading ??= new Promise<GoogleIdentity>((resolve, reject) => {
    const script = document.createElement('script');
    const fail = (): void => {
      window.clearTimeout(timer);
      // A script that answers once this load has given up changes nothing, and the next call loads its own.
      script.onload = null;
      script.onerror = null;
      loading = null;
      script.remove();
      reject(new Error("Google's sign in didn't load"));
    };
    // A stalled connection shows the button's retry rather than nothing at all.
    const timer = window.setTimeout(fail, API_TIMEOUT_MS);
    script.src = SCRIPT_URL;
    script.async = true;
    script.onload = () => {
      window.clearTimeout(timer);
      const id = window.google?.accounts.id;
      if (!id) {
        fail();
        return;
      }
      id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: ({ credential }) => void usePlayer.getState().signIn(credential),
        auto_select: false,
        ux_mode: 'popup',
      });
      resolve(id);
    };
    script.onerror = fail;
    document.head.append(script);
  });
  return loading;
}

/** Marks a sign in unfinished once this page has had focus back for a moment with no credential, or after a few minutes. */
function watchGoogleWindow(): void {
  // Google's button doesn't report a closed window, so focus coming back stands in for it.
  window.clearInterval(watcher);
  const started = Date.now();
  let away = false;
  let backAt = 0;
  watcher = window.setInterval(() => {
    if (usePlayer.getState().signInStatus !== 'waiting') {
      window.clearInterval(watcher);
      return;
    }
    if (!document.hasFocus()) {
      away = true;
      backAt = 0;
      return;
    }
    if (away && backAt === 0) backAt = Date.now();
    const now = Date.now();
    if ((backAt > 0 && now - backAt >= FOCUS_GRACE_MS) || now - started >= WAIT_LIMIT_MS) {
      window.clearInterval(watcher);
      usePlayer.setState({ signInStatus: 'failed' });
    }
  }, POLL_MS);
}

/**
 * Tells whether this build can sign in, which needs a Google client id.
 * @returns False on a clone with no `VITE_GOOGLE_CLIENT_ID`, where sign in hides
 */
export function isSignInAvailable(): boolean {
  return GOOGLE_CLIENT_ID !== '';
}

/**
 * Renders Google's own Continue with Google button into an element, its credential signing in through the player store.
 * @param element - An empty element for the button, still on the page
 * @param width - The width to fill in px, kept between Google's 200 and 400
 * @returns True once it rendered, and false with sign in unavailable or Google's script unreachable
 */
export async function renderGoogleButton(element: HTMLElement, width: number): Promise<boolean> {
  if (!isSignInAvailable()) return false;
  let id: GoogleIdentity;
  try {
    id = await loadGoogle();
  } catch {
    return false;
  }
  if (!element.isConnected) return false;
  id.renderButton(element, {
    type: 'standard',
    theme: 'outline',
    size: 'large',
    text: 'continue_with',
    shape: 'rectangular',
    logo_alignment: 'left',
    width: Math.round(Math.min(BUTTON_WIDTH.max, Math.max(BUTTON_WIDTH.min, width))),
    locale: 'en',
    click_listener: () => {
      usePlayer.setState({ signInStatus: 'waiting' });
      watchGoogleWindow();
    },
  });
  return true;
}
