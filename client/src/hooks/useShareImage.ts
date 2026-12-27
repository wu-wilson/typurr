import { useCallback, useEffect, useRef, useState } from 'react';

import { drawShareCard } from '../components/Results/shareCard';

import { useIntoView } from './useIntoView';
import { useTouch } from './useTouch';

import { download } from '../lib/file';
import { formatSpeed } from '../lib/format';

import type { ShareCard } from '../components/Results/shareCard';

const SAVED_MS = 2000;

type ShareState = 'idle' | 'saving' | 'retrying' | 'saved' | 'failed';

export interface ShareImage {
  state: ShareState;
  file: string | null;
  save: () => void;
  lineRef: React.RefObject<HTMLDivElement | null>;
}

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
            const closedByPlayer = err instanceof DOMException && err.name === 'AbortError';
            if (closedByPlayer) {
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
