import React, { useEffect, useRef } from 'react';
import { useStore } from 'zustand';

import { Words } from './Words';

import { useBreakpoint } from '../../hooks/useBreakpoint';
import { usePlayer } from '../../store/player';

import type { TypingTest } from '../../hooks/useTypingTest';
import type { Settings } from '../../types/settings';

const TEXT_SIZE: Record<'phone' | 'desktop', Record<Settings['textSize'], number>> = {
  phone: { s: 16, m: 18, l: 20 },
  desktop: { s: 22, m: 26, l: 30 },
};

const LINES = { phone: { lineHeight: 1.65, lines: 4 }, desktop: { lineHeight: 1.7, lines: 3 } };

interface TypingAreaProps {
  test: TypingTest;
  faded: boolean;
}

export const TypingArea: React.FC<TypingAreaProps> = ({ test, faded }) => {
  const layout = useBreakpoint() === 'phone' ? 'phone' : 'desktop';
  const caret = usePlayer((state) => state.settings.caret);
  const textSize = usePlayer((state) => state.settings.textSize);
  const areaRef = useRef<HTMLDivElement>(null);
  useStore(test.keystrokes);

  const running = test.phase === 'running';
  useEffect(() => {
    const scrollToWords = (): void => areaRef.current?.firstElementChild?.scrollIntoView({ block: 'nearest' });
    if (running) scrollToWords();
    return faded ? scrollToWords : undefined;
  }, [running, faded]);

  return (
    <div
      ref={areaRef}
      onMouseDown={(event) => event.preventDefault()}
      onClick={test.focusWords}
      className={`fade cursor-text overflow-x-clip px-4 pb-[18px] pt-4 md:px-12 md:pb-[34px] md:pt-8 ${faded ? 'opacity-40' : ''}`}
    >
      <Words
        key={test.run.id}
        session={test.run.engine.session}
        inputRef={test.inputRef}
        caret={caret}
        blink={test.phase === 'ready'}
        fontSize={TEXT_SIZE[layout][textSize]}
        {...LINES[layout]}
      />
    </div>
  );
};
