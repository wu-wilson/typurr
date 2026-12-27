import React, { memo } from 'react';

import { usePlayer } from '../../store/player';

interface KeyHintsProps {
  faded: boolean;
}

const KeyHintsView: React.FC<KeyHintsProps> = ({ faded }) => {
  const quickRestart = usePlayer((state) => state.settings.quickRestart);

  return (
    <p className={`fade mt-3.5 flex min-h-9 items-center justify-end gap-5 text-label text-ink-3 max-md:hidden pointer-coarse:hidden ${faded ? 'opacity-30' : ''}`}>
      {quickRestart === 'tab' && (
        <span className="flex items-center gap-[7px]">
          <kbd>tab</kbd> restart
        </span>
      )}
      <span className="flex items-center gap-[7px]">
        <kbd>esc</kbd> settings
      </span>
    </p>
  );
};

export const KeyHints = memo(KeyHintsView);
