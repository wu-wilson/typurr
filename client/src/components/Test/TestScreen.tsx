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

/**
 * The typing test, Type in the navigation, with its results in place after each test.
 * @returns The test screen, with the starter boxes' reveal over whatever is on it
 */
export const TestScreen: React.FC = () => {
  const test = useTypingTest();
  const phone = useBreakpoint() === 'phone';
  const stage = useOnboardingStage();
  const meet = useOnboarding((state) => state.meet);
  const { phase, run, restart, replay, retrySave } = test;
  const firstRun = useRef(run.id);
  // The starter boxes' reveal covers the test, and their pick takes its place until Start typing.
  const shown = stage === null || stage === 'welcome' || stage === 'halfway';
  useTestKeys(test, shown);
  // A test another page asks for in the route's state starts at once.
  useRequestedTest();

  // A new test can take the pressed control with it, like Start again or Next test. With a keyboard the words have taken
  // focus by now, and on a touch screen, whose keyboard comes up only for a tap on the words, focus rests on `main`. The
  // first test leaves focus where the page's load put it.
  useEffect(() => {
    if (run.id !== firstRun.current && isFocusLost()) focusMain();
  }, [run.id]);

  // The boxes can open over a result, from Unlock your first cat or a guest signing in from its line, or over a test
  // under way, from Unlock the next cat, and a fresh test waits under them.
  useEffect(() => {
    if (stage === 'reveal' && phase !== 'ready') restart();
  }, [stage, phase, restart]);

  let content = <TestView test={test} stage={stage} shown={shown} />;
  if (phase === 'done' && test.result) {
    const { words } = test.result;
    content = <Results result={test.result} onNext={restart} onSameWords={() => replay(words)} onMeetFirstCat={meet} onRetry={retrySave} />;
  }

  // While a test runs, and on a phone while it's paused, the header and a phone's bars go quiet, and they come back for
  // results. The test and results are centered in the space under the header with 40px kept free below (16 on a phone,
  // where results start at the top), and with a touch screen's keyboard up on a phone the test sits high, clear of it.
  return (
    <PageLayout title={null} phoneBar="brand" notices={false} quiet={shown && (phase === 'running' || (phone && phase === 'paused'))}>
      <h1 className="sr-only">Type</h1>
      <ResultAnnouncer result={test.result} />
      <div className="flex flex-1 flex-col justify-center pb-4 md:pb-10 [&:has([data-keyboard-up])]:justify-start">{content}</div>
      <StarterFlow />
    </PageLayout>
  );
};
