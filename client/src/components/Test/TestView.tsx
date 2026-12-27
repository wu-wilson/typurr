import React, { useState } from 'react';
import { useStore } from 'zustand';

import { onceTapLands } from './press';
import { TestColumn } from './TestColumn';
import { Onboarding } from '../Onboarding/Onboarding';

import { useBreakpoint } from '../../hooks/useBreakpoint';
import { useOnboarding } from '../../hooks/useOnboarding';
import { useTestFocus } from '../../hooks/useTestFocus';
import { useTestInput } from '../../hooks/useTestInput';
import { useTouch } from '../../hooks/useTouch';

import type { OnboardingStage } from '../../hooks/useOnboarding';
import type { TypingTest } from '../../hooks/useTypingTest';

const READ_AHEAD = 12;
const FOLLOWS_CARET = 'pointer-fine:absolute pointer-fine:-mt-6 pointer-fine:h-12 pointer-fine:text-[36px] pointer-fine:[translate:var(--caret)]';

function useRedrawOnKeystroke({ keystrokes }: TypingTest): void {
  useStore(keystrokes);
}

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
  useRedrawOnKeystroke(test);
  useTestFocus(test, shown && !sheetOpen, phone, stage);
  const { session } = test.run.engine;
  const index = session.typed.length - 1;

  if (stage === 'pick') return <Onboarding />;
  const keyboardLowered = test.phase === 'abandoned';
  const keyboardUp = phone && touch && focused && !keyboardLowered;
  const shelved = stage !== null && !keyboardUp;
  return (
    <div className="pointer-fine:relative">
      <input
        ref={test.inputRef}
        type="text"
        aria-label="Type the words"
        aria-describedby="typing-words"
        autoCapitalize="off"
        autoCorrect="off"
        autoComplete="off"
        spellCheck={false}
        className={`pointer-events-none absolute left-0 top-0 h-px w-px text-[16px] opacity-0 md:fixed ${FOLLOWS_CARET}`}
        data-keyboard-up={keyboardUp || undefined}
        {...handlers}
        onFocus={() => setFocused(true)}
        onBlur={() => {
          handlers.onBlur();
          onceTapLands(() => setFocused(document.hasFocus() && document.activeElement === test.inputRef.current));
        }}
      />
      <span id="typing-words" translate="no" className="sr-only">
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
    </div>
  );
};
