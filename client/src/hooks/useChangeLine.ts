import { useCallback, useEffect, useRef, useState } from 'react';

import { usePlayer } from '../store/player';
import { useUi } from '../store/ui';

import type { ChangeOutcome, PlayerState } from '../types/player';

type ChangeResult = 'saved' | 'shownHere' | 'leftToPage';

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

async function sendChange(change: () => Promise<ChangeOutcome>, stillShowing: () => boolean): Promise<ChangeResult> {
  const { countChangeInPlace } = useUi.getState();
  countChangeInPlace(1);
  try {
    const outcome = await change();
    if (outcome.ok) return 'saved';
    const line = changeFailedLine();
    if (outcome.reason !== 'failed' || line === undefined || !stillShowing()) return 'leftToPage';
    usePlayer.getState().claimNotice(line);
    return 'shownHere';
  } finally {
    countChangeInPlace(-1);
  }
}

export function useChangeLine(showing: string | undefined, about: (state: PlayerState) => string): UseChangeLineResult {
  const [failed, setFailed] = useState<FailedChange | null>(null);
  const [sending, setSending] = useState(0);
  const now = usePlayer(about);
  const failedHere = failed !== null && (showing === undefined || failed.at === showing);
  const holds = failedHere && (sending > 0 || failed.about === now);
  const mounted = useRef(true);
  const latestShowing = useRef(showing);
  const latestAbout = useRef(about);

  useEffect(() => {
    latestShowing.current = showing;
    latestAbout.current = about;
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
      const result = await sendChange(change, () => mounted.current && (latestShowing.current === undefined || latestShowing.current === at));
      if (result === 'shownHere') setFailed({ at, about: latestAbout.current(usePlayer.getState()) });
      return result === 'saved';
    } finally {
      setSending((count) => count - 1);
    }
  }, []);

  return { failed: holds ? failed.at : null, send };
}
