import React, { useState } from 'react';
import { useStore } from 'zustand';

import { Practicing } from './Practicing';
import { TestColumn } from './TestColumn';
import { Invite } from '../Challenge/Invite';
import { Rematching } from '../Challenge/Rematching';
import { Onboarding } from '../Onboarding/Onboarding';

import { useBreakpoint } from '../../hooks/useBreakpoint';
import { useOnboarding } from '../../hooks/useOnboarding';
import { useTestFocus } from '../../hooks/useTestFocus';
import { useTestInput } from '../../hooks/useTestInput';
import { useTouch } from '../../hooks/useTouch';

import type { OnboardingStage } from '../../hooks/useOnboarding';
import type { TypingTest } from '../../hooks/useTypingTest';

const READ_AHEAD = 12;

interface TestViewProps {
  test: TypingTest;
  stage: OnboardingStage;
  shown: boolean;
}

export const TestView: React.FC<TestViewProps> = ({ test, stage, shown }) => {
  const phone = useBreakpoint() === 'phone';
  const touch = useTouch();
  const asking = useOnboarding((state) => state.asking);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [focused, setFocused] = useState(false);
  if (sheetOpen && !phone) setSheetOpen(false);
  const handlers = useTestInput(test);
  useStore(test.keystrokes);
  useTestFocus(test, shown && !sheetOpen, phone, stage);
  const { session } = test.run.engine;
  const index = session.typed.length - 1;

  if (stage === 'pick') return <Onboarding />;
  const keyboardUp = phone && touch && focused && test.phase !== 'abandoned';
  const { challenge, practiceLetters, rematch } = test.run;
  let onShelf: React.ReactNode = null;
  if (!keyboardUp && challenge) onShelf = <Invite challenge={challenge} />;
  else if (!keyboardUp && rematch) onShelf = <Rematching name={rematch.name} />;
  else if (!keyboardUp && practiceLetters) onShelf = <Practicing letters={practiceLetters} />;
  else if (!keyboardUp && stage !== null) onShelf = <Onboarding />;
  return (
    <div className="relative">
      <input
        ref={test.inputRef}
        type="text"
        aria-label="Type the words"
        aria-describedby="typing-words"
        autoCapitalize="off"
        autoCorrect="off"
        autoComplete="off"
        spellCheck={false}
        className="pointer-events-none absolute -mt-6 h-12 w-px text-[36px] opacity-0"
        data-keyboard-up={keyboardUp || undefined}
        {...handlers}
        onFocus={() => setFocused(true)}
        onBlur={() => {
          handlers.onBlur();
          window.setTimeout(() => setFocused(document.hasFocus() && document.activeElement === test.inputRef.current));
        }}
      />
      <span id="typing-words" translate="no" className="sr-only">
        {session.words.slice(index, index + READ_AHEAD).join(' ')}
      </span>
      <TestColumn
        test={test}
        phone={phone}
        onShelf={onShelf}
        signInStep={!(stage === 'welcome' && asking)}
        sheetOpen={sheetOpen}
        onSheetOpen={setSheetOpen}
      />
    </div>
  );
};
