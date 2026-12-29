import React, { useEffect, useRef } from 'react';

import { TestView } from './TestView';
import { PageLayout } from '../common/PageLayout';
import { StarterFlow } from '../Onboarding/StarterFlow';
import { ResultAnnouncer } from '../Results/ResultAnnouncer';
import { Results } from '../Results/Results';

import { useBreakpoint } from '../../hooks/useBreakpoint';
import { useOnboarding, useOnboardingStage } from '../../hooks/useOnboarding';
import { useRequestedTest } from '../../hooks/useRequestedTest';
import { useTestKeys } from '../../hooks/useTestKeys';
import { useTypingTest } from '../../hooks/useTypingTest';

import { focusMain, isFocusLost } from '../../lib/focus';

export const TestScreen: React.FC = () => {
  const test = useTypingTest();
  const phone = useBreakpoint() === 'phone';
  const stage = useOnboardingStage();
  const meet = useOnboarding((state) => state.meet);
  const { phase, run, restart, replay, retrySave } = test;
  const firstRun = useRef(run.id);
  const shown = stage === null || stage === 'welcome' || stage === 'halfway';
  useTestKeys(test, shown);
  useRequestedTest();

  useEffect(() => {
    if (run.id !== firstRun.current && isFocusLost()) focusMain();
  }, [run.id]);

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
    <PageLayout title={null} phoneBar="brand" notices={false} quiet={shown && (phase === 'running' || (phone && phase === 'paused'))} view={view}>
      <h1 className="sr-only">Type</h1>
      <ResultAnnouncer result={test.result} />
      <div className="flex flex-1 flex-col justify-center pb-4 md:pb-10 has-data-keyboard-up:justify-start">{content}</div>
      <StarterFlow />
    </PageLayout>
  );
};
