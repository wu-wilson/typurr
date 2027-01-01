import React, { useEffect, useRef } from 'react';

import { PageLayout } from '../common/PageLayout';
import { StarterFlow } from '../Onboarding/StarterFlow';
import { ResultAnnouncer } from '../Results/ResultAnnouncer';
import { Results } from '../Results/Results';

import { useBreakpoint } from '../../hooks/useBreakpoint';
import { useResultView } from '../../hooks/useResultView';
import { useTestKeys } from '../../hooks/useTestKeys';

import { focusMain, isFocusLost } from '../../lib/focus';

import type { TypingTest } from '../../hooks/useTypingTest';

interface TestPageProps {
  name: 'Type' | 'Challenge';
  test: TypingTest;
  shown: boolean;
  view?: string;
  onNext: () => void;
  onSameWords?: () => void;
  children: React.ReactNode;
}

export const TestPage: React.FC<TestPageProps> = ({ name, test, shown, view = 'test', onNext, onSameWords, children }) => {
  const phone = useBreakpoint() === 'phone';
  const { phase, result, run, retrySave } = test;
  const resultView = useResultView(result);
  const firstRun = useRef(run.id);
  useTestKeys(test, shown);

  useEffect(() => {
    if (run.id !== firstRun.current && isFocusLost()) focusMain();
  }, [run.id]);

  return (
    <PageLayout title={name === 'Type' ? null : name} phoneBar="brand" quiet={shown && (phase === 'running' || (phone && phase === 'paused'))} view={result ? 'results' : view}>
      <h1 className="sr-only">{name}</h1>
      <ResultAnnouncer result={result} view={resultView} />
      <div className="flex flex-1 flex-col justify-center pb-4 md:pb-10 has-data-keyboard-up:justify-start">
        {result && resultView ? <Results result={result} view={resultView} onNext={onNext} onSameWords={onSameWords} onRetry={retrySave} /> : children}
      </div>
      <StarterFlow />
    </PageLayout>
  );
};
