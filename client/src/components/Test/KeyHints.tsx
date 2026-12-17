import React, { memo } from 'react';

import { Key } from './Key';

import { usePlayer } from '../../store/player';

interface KeyHintsProps {
  /** Faded to 0.3, as while a test runs. */
  faded: boolean;
}

/**
 * The shortcut hints, memoized so a keystroke redraws only what typing changes.
 * @param props - Whether they're faded
 * @returns The hints
 */
const KeyHintsView: React.FC<KeyHintsProps> = ({ faded }) => {
  const quickRestart = usePlayer((state) => state.settings.quickRestart);

  return (
    <p className={`fade mt-3.5 flex min-h-9 items-center justify-end gap-5 text-label text-ink-3 max-md:hidden [@media(pointer:coarse)]:hidden ${faded ? 'opacity-30' : ''}`}>
      {quickRestart === 'tab' && (
        <span className="flex items-center gap-[7px]">
          <Key>tab</Key> restart
        </span>
      )}
      <span className="flex items-center gap-[7px]">
        <Key>esc</Key> settings
      </span>
    </p>
  );
};

/**
 * The row under the words card: tab restart, while Quick restart is on, and esc settings, at its right end.
 * @param props - Whether it's faded, as while a test runs
 * @returns The hints, hidden on a phone or a touch screen, which has no keys to press
 */
export const KeyHints = memo(KeyHintsView);
