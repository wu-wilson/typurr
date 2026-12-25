import { useCallback, useEffect, useRef, useState } from 'react';

import { usePlayer } from '../store/player';
import { useUi } from '../store/ui';

import type { ChangeOutcome, PlayerState } from '../types/player';

/** How a change went: saved, failed with the control showing its line, or failed with the line left where it was. */
type ChangeResult = 'saved' | 'shown' | 'left';

/** A change that didn't save: the name it was sent with, and what it was about as the failure left it. */
interface FailedChange {
  at: string;
  about: string;
}

/** Result of {@link useChangeLine}. */
interface UseChangeLineResult {
  /** Where the last change sent from here didn't save, by the name it was sent with, or null. */
  failed: string | null;
  /** Sends a change, named for where it was made, and resolves true once the server takes it. */
  send: (at: string, change: () => Promise<ChangeOutcome>) => Promise<boolean>;
}

/**
 * Finds the store's line about a change that didn't save.
 * @returns The line's id, or undefined while none is up
 */
function changeFailedLine(): number | undefined {
  const { notice } = usePlayer.getState();
  return notice?.kind === 'changeFailed' ? notice.id : undefined;
}

/**
 * Sends a change from a control that says beside itself when it doesn't save.
 * @param change - The store action that makes the change
 * @param present - Whether the control is still there to show the line
 * @returns Once the change is answered: saved, shown when the control claimed the store's line for its own, so the page
 *   keeps any earlier line of its own, or left when the line stays the page's
 */
async function sendChange(change: () => Promise<ChangeOutcome>, present: () => boolean): Promise<ChangeResult> {
  const { countChangeInPlace } = useUi.getState();
  // While it's on its way, the page's message leaves its failure to the control.
  countChangeInPlace(1);
  try {
    const outcome = await change();
    if (outcome.ok) return 'saved';
    const line = changeFailedLine();
    // The store raises a new line for each change that failed, and none for one that went stale or that a later change
    // to the same thing replaced, so the line up now is this change's. A control that has gone, like a cat's page that
    // closed, or moved on to another cat leaves its line to the page.
    if (outcome.reason !== 'failed' || line === undefined || !present()) return 'left';
    usePlayer.getState().claimNotice(line);
    return 'shown';
  } finally {
    countChangeInPlace(-1);
  }
}

/**
 * Changes the account from one place on the page and says right there when a change didn't save, until the next one.
 * @param showing - The cat the controls show now, as on a cat's page, where each change is named for that cat, or
 *   undefined where they show no one cat. Controls showing another cat by the time a change fails leave its line to
 *   the page, and moving on to another cat takes the line down.
 * @param about - Reads what the changes from here are about from the player, as a string, like the seats in order. The
 *   line goes once it changes from anywhere, since the line says it's back the way it was.
 * @returns Where the last change from here failed, and the way to send one
 */
export function useChangeLine(showing: string | undefined, about: (state: PlayerState) => string): UseChangeLineResult {
  const [failed, setFailed] = useState<FailedChange | null>(null);
  // Changes from here still on their way, which move what a line is about as they go back, so it holds until they settle.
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

  // Once what the line is about has changed, it's no longer back the way it was, so the line goes for good, as it does
  // once the controls show another cat.
  useEffect(() => {
    if (failed && !holds) setFailed(null);
  }, [failed, holds]);

  const send = useCallback(async (at: string, change: () => Promise<ChangeOutcome>): Promise<boolean> => {
    setFailed(null);
    setSending((count) => count + 1);
    try {
      const result = await sendChange(change, () => mounted.current && (shown.current === undefined || shown.current === at));
      // The store has already put the change back, so this is what the line says is back the way it was.
      if (result === 'shown') setFailed({ at, about: reads.current(usePlayer.getState()) });
      return result === 'saved';
    } finally {
      setSending((count) => count - 1);
    }
  }, []);

  return { failed: holds ? failed.at : null, send };
}
