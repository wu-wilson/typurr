import React, { useEffect } from 'react';

import { TestPage } from './TestPage';
import { TestView } from './TestView';
import { rematchNews } from '../Challenge/rematchNews';

import { useOnboardingStage } from '../../hooks/useOnboarding';
import { useRequestedTest } from '../../hooks/useRequestedTest';
import { useTypingTest } from '../../hooks/useTypingTest';
import { usePlayer } from '../../store/player';

export const TestScreen: React.FC = () => {
  const test = useTypingTest();
  const stage = useOnboardingStage();
  const sub = usePlayer((state) => state.sub);
  const { phase, restart, replay } = test;
  const shown = stage === null || stage === 'welcome' || stage === 'halfway';
  useRequestedTest();

  useEffect(() => {
    if (stage === 'reveal' && phase !== 'ready') restart();
  }, [stage, phase, restart]);

  const rematch = test.result && rematchNews(test.result, sub);

  return (
    <TestPage name="Type" test={test} rematch={rematch} shown={shown} view={stage === 'pick' ? 'pick' : 'test'} onNext={restart} onSameWords={replay}>
      <TestView test={test} stage={stage} shown={shown} />
    </TestPage>
  );
};
