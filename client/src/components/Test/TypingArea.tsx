import React from 'react';

import { Words } from './Words';

import { useBreakpoint } from '../../hooks/useBreakpoint';
import { usePlayer } from '../../store/player';

import type { TypingTest } from '../../hooks/useTypingTest';
import type { Settings } from '../../types/settings';

/** Text sizes in px for each of Settings' sizes: 22, 26 and 30 from desktop up, 16, 18 and 20 on a phone. */
const TEXT_SIZE: Record<'phone' | 'desktop', Record<Settings['textSize'], number>> = {
  phone: { s: 16, m: 18, l: 20 },
  desktop: { s: 22, m: 26, l: 30 },
};

/** The words' line height and how many lines show: three from desktop up, four on a phone's narrower card. */
const LINES = { phone: { lineHeight: 1.65, lines: 4 }, desktop: { lineHeight: 1.7, lines: 3 } };

interface TypingAreaProps {
  test: TypingTest;
  /** Dims the words so the shelf's message leads, as while paused or after a test left alone. */
  faded: boolean;
}

/**
 * The words card's body: the words at Settings' text size and caret, which a click or tap resumes or focuses.
 * @param props - The test and whether the words are dimmed
 * @returns The typing area
 */
export const TypingArea: React.FC<TypingAreaProps> = ({ test, faded }) => {
  const layout = useBreakpoint() === 'phone' ? 'phone' : 'desktop';
  const caret = usePlayer((state) => state.settings.caret);
  const textSize = usePlayer((state) => state.settings.textSize);

  // A press never takes focus from the input, so clicking the words mid test doesn't pause it.
  return (
    <div
      onMouseDown={(event) => event.preventDefault()}
      onClick={test.focusWords}
      className={`fade cursor-text px-4 pb-[18px] pt-4 md:px-12 md:pb-[34px] md:pt-8 ${faded ? 'opacity-40' : ''}`}
    >
      <Words key={test.run.id} session={test.run.engine.session} caret={caret} blink={test.phase === 'ready'} fontSize={TEXT_SIZE[layout][textSize]} {...LINES[layout]} />
    </div>
  );
};
