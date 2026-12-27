import { useCallback, useEffect, useRef, useState } from 'react';

import { usePlayer } from '../store/player';
import { useUi } from '../store/ui';

import type { ChangeOutcome, PlayerState } from '../types/player';

type ChangeResult = 'saved' | 'shown' | 'left';

interface FailedChange {
  at: string;
  about: string;
}

interface UseChangeLineResult {
  failed: string | null;
  send: (at: string, change: () => Promise<ChangeOutcome>) => Promise<boolean>;
}

function changeFailedLine(): number | undefined {
  const { notice } = usePlayer.getState();
  return notice?.kind === 'changeFailed' ? notice.id : undefined;
}

async function sendChange(change: () => Promise<ChangeOutcome>, present: () => boolean): Promise<ChangeResult> {
  const { countChangeInPlace } = useUi.getState();
  countChangeInPlace(1);
  try {
    const outcome = await change();
    if (outcome.ok) return 'saved';
    const line = changeFailedLine();
    if (outcome.reason !== 'failed' || line === undefined || !present()) return 'left';
    usePlayer.getState().claimNotice(line);
    return 'shown';
  } finally {
    countChangeInPlace(-1);
  }
}

export function useChangeLine(showing: string | undefined, about: (state: PlayerState) => string): UseChangeLineResult {
  const [failed, setFailed] = useState<FailedChange | null>(null);
  const [sending, setSending] = useState(0);
  const now = usePlayer(about);
  const here = failed !== null && (showing === undefined || failed.at === showing);
  const holds = here && (sending > 0 || failed.about === now);
  const mounted = useRef(true);
  const shown = useRef(showing);
  const reads = useRef(about);

  useEffect(() => {
    shown.current = showing;
    reads.current = about;
  });

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    if (failed && !holds) setFailed(null);
  }, [failed, holds]);

  const send = useCallback(async (at: string, change: () => Promise<ChangeOutcome>): Promise<boolean> => {
    setFailed(null);
    setSending((count) => count + 1);
    try {
      const result = await sendChange(change, () => mounted.current && (shown.current === undefined || shown.current === at));
      if (result === 'shown') setFailed({ at, about: reads.current(usePlayer.getState()) });
      return result === 'saved';
    } finally {
      setSending((count) => count - 1);
    }
  }, []);

  return { failed: holds ? failed.at : null, send };
}
