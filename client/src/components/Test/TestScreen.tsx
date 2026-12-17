import React, { useEffect } from 'react';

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
import { useWearLine } from '../../hooks/useWear';

/**
 * The typing test, Type in the navigation, with its results in place after each test.
 * @returns The test screen, with the starter boxes' reveal over whatever is on it
 */
export const TestScreen: React.FC = () => {
  const test = useTypingTest();
  const phone = useBreakpoint() === 'phone';
  const stage = useOnboardingStage();
  const meet = useOnboarding((state) => state.meet);
  const clearWearLine = useWearLine((state) => state.clear);
  const { phase, restart, replay, retrySave } = test;
  const ended = phase === 'done' || phase === 'abandoned';
  // Results and a test left alone stay on screen whatever the boxes' stage, as when a box opened in another tab turns
  // the account halfway under them, so their keys still start the next test. A test that hasn't ended gives way to the
  // pick, as when another tab signs a paused guest in and every box opens, and the bars it quiets come back for it.
  const shown = stage === null || stage === 'welcome' || stage === 'halfway' || ended;
  useTestKeys(test, shown);
  // A test another page asks for in the route's state starts at once.
  useRequestedTest();

  // The line about a changed look shows once, until the first keystroke.
  useEffect(() => {
    if (phase === 'running') clearWearLine();
  }, [phase, clearWearLine]);

  // The boxes can open over a result, from Unlock your first cat or a guest signing in from its line, and a fresh test
  // waits under them.
  useEffect(() => {
    if (stage === 'reveal' && phase !== 'ready') restart();
  }, [stage, phase, restart]);

  let content = <TestView test={test} stage={stage} />;
  if (phase === 'done' && test.result) {
    const { words } = test.result;
    content = <Results result={test.result} onNext={restart} onSameWords={() => replay(words)} onMeetFirstCat={meet} onRetry={retrySave} />;
  }

  // While a test runs the header and a phone's bars go quiet, and they come back for results. The test and results are
  // centered in the space under the header with 40px kept free below (16 on a phone), and with a touch screen's
  // keyboard up on a phone the test sits high, clear of it.
  return (
    <PageLayout title={null} phoneBar="brand" notices={false} quiet={shown && (phase === 'running' || (phone && phase === 'paused'))}>
      <h1 className="sr-only">Type</h1>
      <ResultAnnouncer result={test.result} />
      <div className="flex flex-1 flex-col justify-center pb-4 md:pb-10 max-md:[@media(pointer:coarse)]:[&:has(input:focus)]:justify-start">{content}</div>
      <StarterFlow />
    </PageLayout>
  );
};
