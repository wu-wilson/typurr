import { useCallback, useEffect, useRef, useState } from 'react';

import { renderGoogleButton } from '../lib/google';

import { API_TIMEOUT_MS } from '../constants/config';

import type { RefObject } from 'react';

/** Result of {@link useGoogleButton}. */
interface UseGoogleButtonResult {
  /** The empty element Google draws its button into. */
  hostRef: RefObject<HTMLDivElement | null>;
  /** Null until Google's button or its stand-in first shows, then true. False when its script couldn't be reached. */
  rendered: boolean | null;
  /** Tries loading Google's script again, after it couldn't be reached. */
  retry: () => void;
}

/** How long (ms) Google's button may take to show once its iframe has loaded, before its stand-in shows instead. */
const SHOW_GRACE_MS = 2000;

/**
 * Waits for Google's button to show in its iframe, which Google sizes once the button inside is drawn.
 * @param frame - Google's button iframe
 * @returns Resolves true once Google has sized it, or false when it loaded and stayed unsized for `SHOW_GRACE_MS`, or
 *   never loaded within `API_TIMEOUT_MS`
 */
function whenShown(frame: HTMLIFrameElement): Promise<boolean> {
  return new Promise((resolve) => {
    const settle = (shown: boolean): void => {
      observer.disconnect();
      frame.removeEventListener('load', handleLoad);
      window.clearTimeout(timer);
      resolve(shown);
    };
    const handleLoad = (): void => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => settle(false), SHOW_GRACE_MS);
    };
    const observer = new MutationObserver(() => {
      if (parseFloat(frame.style.height) > 0) settle(true);
    });
    let timer = window.setTimeout(() => settle(false), API_TIMEOUT_MS);
    observer.observe(frame, { attributes: true, attributeFilter: ['style'] });
    frame.addEventListener('load', handleLoad);
  });
}

/**
 * Draws Google's own Continue with Google button into an element, again whenever the width it fills changes.
 * @param width - The width to fill in px, 0 until it's measured
 * @returns The host element's ref, whether Google has drawn the button in its iframe, and a retry for when Google
 *   couldn't be reached
 */
export function useGoogleButton(width: number): UseGoogleButtonResult {
  const hostRef = useRef<HTMLDivElement>(null);
  const [rendered, setRendered] = useState<boolean | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const host = hostRef.current;
    if (!host || width <= 0) return;
    let cancelled = false;
    delete host.dataset.standIn;
    renderGoogleButton(host, width)
      .then(async (ok) => {
        // Until its button shows, Google keeps a stand-in in this page, which `.gsi-host` in index.css hides unless
        // the button never shows (`data-stand-in`).
        const frame = host.querySelector('iframe');
        if (ok && frame && !(await whenShown(frame)) && !cancelled) host.dataset.standIn = '';
        if (!cancelled) setRendered(ok);
      })
      .catch(() => {
        if (!cancelled) setRendered(false);
      });
    return () => {
      cancelled = true;
    };
  }, [width, attempt]);

  const retry = useCallback(() => {
    setRendered(null);
    setAttempt((count) => count + 1);
  }, []);

  return { hostRef, rendered, retry };
}
