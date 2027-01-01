import React, { useEffect } from 'react';

import { outcomeOf } from './outcome';
import { Results } from '../Results/Results';
import { TestPage } from '../Test/TestPage';
import { TestView } from '../Test/TestView';

import { useMarkSeen } from '../../hooks/useChallengeNews';
import { useNextTest } from '../../hooks/useNextTest';
import { useOnboarding } from '../../hooks/useOnboarding';
import { useTypingTest } from '../../hooks/useTypingTest';
import { usePlayer } from '../../store/player';
import { useTestOptions } from '../../store/test';

import type { OpenChallenge } from '../../types/challenge';

interface ChallengeTestProps {
  challenge: OpenChallenge;
  own: boolean;
  insteadOfReady: React.ReactNode;
}

export const ChallengeTest: React.FC<ChallengeTestProps> = ({ challenge, own, insteadOfReady }) => {
  const test = useTypingTest(challenge);
  useMarkSeen(challenge.rematch ? challenge.id : null);
  const sub = usePlayer((state) => state.sub);
  const meet = useOnboarding((state) => state.meet);
  const nextTest = useNextTest();
  const endRematch = useTestOptions((state) => state.endRematch);
  const { phase, result, retrySave } = test;

  useEffect(() => {
    if (challenge.rematch) endRematch();
  }, [challenge, endRematch]);

  if (insteadOfReady && phase === 'ready') return insteadOfReady;
  const outcome = result && outcomeOf(result, sub, own);

  return (
    <TestPage name="Challenge" test={test} outcome={outcome} shown view={result ? 'results' : 'test'}>
      {result ? (
        <Results result={result} outcome={outcome} onNext={nextTest} onMeetFirstCat={meet} onRetry={retrySave} />
      ) : (
        <TestView test={test} stage={null} shown />
      )}
    </TestPage>
  );
};
