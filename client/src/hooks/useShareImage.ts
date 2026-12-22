import { useCallback, useEffect, useRef, useState } from 'react';

import { formatSpeed } from '../components/Results/format';
import { drawShareCard } from '../components/Results/shareCard';

import { useIntoView } from './useIntoView';
import { useTouch } from './useTouch';

import { download } from '../lib/file';

import type { ShareCard } from '../components/Results/shareCard';

/** How long (ms) the button says Saved. */
const SAVED_MS = 2000;

/** Where Save image stands: waiting, making the card, making it again after a failure, just saved it, or failed. */
type ShareState = 'idle' | 'saving' | 'retrying' | 'saved' | 'failed';

/** Save image's state and its action, from {@link useShareImage}. */
export interface ShareImage {
  state: ShareState;
  /** The file it saved last, named for its number, until another try. */
  file: string | null;
  save: () => void;
  /** The region its line shows in, which comes into view with each line. */
  lineRef: React.RefObject<HTMLDivElement | null>;
}

/**
 * Save image: draws the result's share card, then opens a touch screen's share sheet or downloads it elsewhere.
 * @param card - What the card shows
 * @returns Where saving stands, the file saved, the ref for its line, and a way to save, whose failure only ever touches
 *   the picture, never the result
 */
export function useShareImage(card: ShareCard): ShareImage {
  const touch = useTouch();
  const [state, setState] = useState<ShareState>('idle');
  const [file, setFile] = useState<string | null>(null);
  const timer = useRef(0);
  const lineRef = useIntoView(state === 'failed' ? state : file);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const save = useCallback(() => {
    const name = `typurr-${formatSpeed(card.wpm)}-wpm.png`;
    window.clearTimeout(timer.current);
    setState((shown) => (shown === 'failed' ? 'retrying' : 'saving'));
    setFile(null);
    drawShareCard(card)
      .then(async (blob) => {
        const image = new File([blob], name, { type: 'image/png' });
        if (touch && navigator.canShare?.({ files: [image] })) {
          try {
            await navigator.share({ files: [image] });
            setState('idle');
            return;
          } catch (err) {
            // Closing the share sheet isn't a failure. A sheet the browser wouldn't open falls back to a download.
            if (err instanceof DOMException && err.name === 'AbortError') {
              setState('idle');
              return;
            }
          }
        }
        download(blob, name);
        setFile(name);
        setState('saved');
        timer.current = window.setTimeout(() => setState('idle'), SAVED_MS);
      })
      .catch(() => setState('failed'));
  }, [card, touch]);

  return { state, file, save, lineRef };
}
