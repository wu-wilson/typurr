import { useEffect, useEffectEvent, useState } from 'react';

import { useChangeLine } from './useChangeLine';
import { usePlayer } from '../store/player';

const MAX_LENGTH = 24;

const LINES = {
  refused: "That name won't work. Try just letters.",
  failed: "Your new name didn't save.",
} as const;

interface Draft {
  text: string;
  sub: string | null;
}

export interface NameEditor {
  name: string | null;
  draft: string | null;
  refused: boolean;
  problem: string | null;
  edit: () => void;
  type: (text: string) => void;
  keep: () => void;
  drop: () => void;
}

export function useNameEditor(): NameEditor {
  const name = usePlayer((state) => state.challengeName);
  const setChallengeName = usePlayer((state) => state.setChallengeName);
  const { failed, send, clear } = useChangeLine(undefined, (state) => state.challengeName ?? '');
  const [draft, setDraft] = useState<Draft | null>(null);
  const [lastRefused, setLastRefused] = useState(false);
  const refused = failed !== null && lastRefused;

  const edit = (): void => {
    clear();
    setDraft({ text: name ?? '', sub: usePlayer.getState().sub });
  };

  const type = (text: string): void => {
    setDraft((current) => current && { ...current, text: Array.from(text).slice(0, MAX_LENGTH).join('') });
  };

  const drop = (): void => {
    clear();
    setDraft(null);
  };

  const keep = (): void => {
    if (!draft) return;
    drop();
    const next = draft.text.trim();
    const switched = usePlayer.getState().sub !== draft.sub;
    if (switched || next === '' || next === name) return;
    let isRefused = false;
    void send('name', async () => {
      const outcome = await setChallengeName(next);
      isRefused = !outcome.ok && outcome.reason === 'refused';
      return outcome;
    }).then(() => {
      setLastRefused(isRefused);
      if (isRefused) setDraft((current) => current ?? draft);
    });
  };

  const keepOnLeaving = useEffectEvent(keep);
  useEffect(() => () => keepOnLeaving(), []);

  const line = refused ? LINES.refused : LINES.failed;
  return { name, draft: draft && draft.text, refused, problem: failed === null ? null : line, edit, type, keep, drop };
}
