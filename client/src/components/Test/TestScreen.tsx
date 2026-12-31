import React, { useEffect } from 'react';

import { TestPage } from './TestPage';
import { TestView } from './TestView';
import { Results } from '../Results/Results';

import { useOnboarding, useOnboardingStage } from '../../hooks/useOnboarding';
import { useRequestedTest } from '../../hooks/useRequestedTest';
import { useTypingTest } from '../../hooks/useTypingTest';

export const TestScreen: React.FC = () => {
  const test = useTypingTest();
  const stage = useOnboardingStage();
  const meet = useOnboarding((state) => state.meet);
  const { phase, restart, replay, retrySave } = test;
  const shown = stage === null || stage === 'welcome' || stage === 'halfway';
  useRequestedTest();

  useEffect(() => {
    if (stage === 'reveal' && phase !== 'ready') restart();
  }, [stage, phase, restart]);

  let view = stage === 'pick' ? 'pick' : 'test';
  let content = <TestView test={test} stage={stage} shown={shown} />;
  if (test.result) {
    view = 'results';
    content = <Results result={test.result} onNext={restart} onSameWords={replay} onMeetFirstCat={meet} onRetry={retrySave} />;
  }

  return (
    <TestPage name="Type" test={test} shown={shown} view={view}>
      {content}
    </TestPage>
  );
};
