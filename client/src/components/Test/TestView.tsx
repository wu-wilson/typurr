import React, { useState } from 'react';

import { Practicing } from './Practicing';
import { TestColumn } from './TestColumn';
import { TypingInput } from './TypingInput';
import { Invite } from '../Challenge/Invite';
import { Rematching } from '../Challenge/Rematching';
import { Onboarding } from '../Onboarding/Onboarding';

import { useBreakpoint } from '../../hooks/useBreakpoint';
import { useOnboarding } from '../../hooks/useOnboarding';
import { useTestFocus } from '../../hooks/useTestFocus';
import { useTouch } from '../../hooks/useTouch';

import type { OnboardingStage } from '../../hooks/useOnboarding';
import type { TypingTest } from '../../hooks/useTypingTest';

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
  useTestFocus(test, shown && !sheetOpen, phone, stage);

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
      <TypingInput test={test} keyboardUp={keyboardUp} onFocused={setFocused} />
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
