import React, { useEffect } from 'react';

import { TestPage } from './TestPage';
import { TestView } from './TestView';

import { useOnboardingStage } from '../../hooks/useOnboarding';
import { useRequestedTest } from '../../hooks/useRequestedTest';
import { useTypingTest } from '../../hooks/useTypingTest';

export const TestScreen: React.FC = () => {
  const test = useTypingTest();
  const stage = useOnboardingStage();
  const { phase, restart, replay } = test;
  const shown = stage === null || stage === 'welcome' || stage === 'halfway';
  useRequestedTest();

  useEffect(() => {
    if (stage === 'reveal' && phase !== 'ready') restart();
  }, [stage, phase, restart]);

  return (
    <TestPage name="Type" test={test} shown={shown} view={stage === 'pick' ? 'pick' : 'test'} onNext={restart} onSameWords={replay}>
      <TestView test={test} stage={stage} shown={shown} />
    </TestPage>
  );
};
