import React, { useState } from 'react';

import { TestColumn } from './TestColumn';
import { Onboarding } from '../Onboarding/Onboarding';

import { useBreakpoint } from '../../hooks/useBreakpoint';
import { useKeystrokes } from '../../hooks/useKeystrokes';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { useOnboarding } from '../../hooks/useOnboarding';
import { useTestFocus } from '../../hooks/useTestFocus';
import { useTestInput } from '../../hooks/useTestInput';

import type { OnboardingStage } from '../../hooks/useOnboarding';
import type { TypingTest } from '../../hooks/useTypingTest';

/** Words the input's description reads ahead, for a screen reader. */
const READ_AHEAD = 12;

interface TestViewProps {
  test: TypingTest;
  /** The starter boxes' stage, or null once onboarding is over or set aside. */
  stage: OnboardingStage;
}

/**
 * A test that's ready, running, paused or left alone: the typing input and the words card.
 * @param props - The test, and the onboarding's stage, whose welcome or boxes stand on the shelf and whose pick
 *   replaces the test until Start typing
 * @returns The test, or the pick in its place
 */
export const TestView: React.FC<TestViewProps> = ({ test, stage }) => {
  const phone = useBreakpoint() === 'phone';
  const touch = useMediaQuery('(pointer: coarse)');
  const asking = useOnboarding((state) => state.asking);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [focused, setFocused] = useState(false);
  // The sheet belongs to a phone's layout, so a turn to desktop's closes it rather than leaving it to open on the way back.
  if (sheetOpen && !phone) setSheetOpen(false);
  const handlers = useTestInput(test);
  // The test redraws with every keystroke, and the page around it doesn't.
  useKeystrokes(test.keystrokes);
  // A phone's test sheet covers the test while it's open, so the test takes focus back as it closes.
  useTestFocus(test, (stage === null || stage === 'welcome' || stage === 'halfway') && !sheetOpen, phone, stage);
  const { session } = test.run.engine;
  const index = session.typed.length - 1;

  // A test left alone stays on screen whatever the stage, so its keys still start the next test.
  if (stage === 'pick' && test.phase !== 'abandoned') return <Onboarding />;
  // A touch screen's keyboard comes up with focus, so there the words sit high, clear of it (`data-keyboard-up`, which
  // the screen reads), and the welcome, the boxes left and, under their reveal, the boxes still waiting give way on the
  // shelf. A narrow window with a mouse focuses the words on load and has no keyboard to clear, so it keeps them.
  const keyboardUp = phone && touch && focused;
  const shelved = stage !== null && stage !== 'pick' && !keyboardUp;
  return (
    <>
      {/* A real, labeled text field that stays mounted as the layout around it changes, so focus, and a phone's
          keyboard, survive the change. From desktop up it's fixed to the window: the browser scrolls to an input as it's
          typed in, which on a page that scrolls, like a short window, would carry the words out of view. */}
      <input
        ref={test.inputRef}
        type="text"
        aria-label="Type the words"
        aria-describedby="typing-words"
        autoCapitalize="off"
        autoCorrect="off"
        autoComplete="off"
        spellCheck={false}
        className="pointer-events-none absolute left-0 top-0 h-px w-px text-[16px] opacity-0 md:fixed"
        data-keyboard-up={keyboardUp || undefined}
        {...handlers}
        onFocus={() => setFocused(true)}
        onBlur={() => {
          handlers.onBlur();
          // The words come down a moment after focus goes, once the tap that took it has landed: a phone's browser finds
          // what the tap lifts on after focus has moved, and a control that moved with the words would miss it. A page
          // that has lost focus has no keyboard up, though the input may still be its active element.
          window.setTimeout(() => setFocused(document.hasFocus() && document.activeElement === test.inputRef.current));
        }}
      />
      <span id="typing-words" className="sr-only">
        {session.words.slice(index, index + READ_AHEAD).join(' ')}
      </span>
      <TestColumn
        test={test}
        phone={phone}
        onboarding={shelved ? <Onboarding /> : null}
        signInStep={!(stage === 'welcome' && asking)}
        sheetOpen={sheetOpen}
        onSheetOpen={setSheetOpen}
      />
    </>
  );
};
