import React, { useEffect, useRef } from 'react';

import { PageLayout } from '../common/PageLayout';
import { StarterFlow } from '../Onboarding/StarterFlow';
import { ResultAnnouncer } from '../Results/ResultAnnouncer';

import { useBreakpoint } from '../../hooks/useBreakpoint';
import { useTestKeys } from '../../hooks/useTestKeys';

import { focusMain, isFocusLost } from '../../lib/focus';

import type { TypingTest } from '../../hooks/useTypingTest';
import type { Outcome } from '../Challenge/outcome';
import type { RematchNews } from '../Challenge/rematchNews';

interface TestPageProps {
  name: 'Type' | 'Challenge';
  test: TypingTest;
  outcome?: Outcome | null;
  rematch?: RematchNews | null;
  shown: boolean;
  view: string;
  children: React.ReactNode;
}

export const TestPage: React.FC<TestPageProps> = ({ name, test, outcome = null, rematch = null, shown, view, children }) => {
  const phone = useBreakpoint() === 'phone';
  const { phase, result, run } = test;
  const firstRun = useRef(run.id);
  useTestKeys(test, shown);

  useEffect(() => {
    if (run.id !== firstRun.current && isFocusLost()) focusMain();
  }, [run.id]);

  return (
    <PageLayout title={name === 'Type' ? null : name} phoneBar="brand" quiet={shown && (phase === 'running' || (phone && phase === 'paused'))} view={view}>
      <h1 className="sr-only">{name}</h1>
      <ResultAnnouncer result={result} outcome={outcome} rematch={rematch} />
      <div className="flex flex-1 flex-col justify-center pb-4 md:pb-10 has-data-keyboard-up:justify-start">{children}</div>
      <StarterFlow />
    </PageLayout>
  );
};
