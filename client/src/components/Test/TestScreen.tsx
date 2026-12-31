import React, { useEffect } from 'react';

import { TestPage } from './TestPage';
import { TestView } from './TestView';
import { rematchNews } from '../Challenge/rematchNews';
import { Results } from '../Results/Results';

import { useOnboarding, useOnboardingStage } from '../../hooks/useOnboarding';
import { useRequestedTest } from '../../hooks/useRequestedTest';
import { useTypingTest } from '../../hooks/useTypingTest';
import { usePlayer } from '../../store/player';

export const TestScreen: React.FC = () => {
  const test = useTypingTest();
  const stage = useOnboardingStage();
  const meet = useOnboarding((state) => state.meet);
  const sub = usePlayer((state) => state.sub);
  const { phase, restart, replay, retrySave } = test;
  const shown = stage === null || stage === 'welcome' || stage === 'halfway';
  useRequestedTest();

  useEffect(() => {
    if (stage === 'reveal' && phase !== 'ready') restart();
  }, [stage, phase, restart]);

  const rematch = test.result && rematchNews(test.result, sub);
  let view = stage === 'pick' ? 'pick' : 'test';
  let content = <TestView test={test} stage={stage} shown={shown} />;
  if (test.result) {
    view = 'results';
    content = <Results result={test.result} rematch={rematch} onNext={restart} onSameWords={replay} onMeetFirstCat={meet} onRetry={retrySave} />;
  }

  return (
    <TestPage name="Type" test={test} rematch={rematch} shown={shown} view={view}>
      {content}
    </TestPage>
  );
};
