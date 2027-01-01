import React from 'react';
import { useNavigate } from 'react-router';

import { Results } from '../Results/Results';
import { TestPage } from '../Test/TestPage';
import { TestView } from '../Test/TestView';

import { useMarkSeen } from '../../hooks/useChallengeNews';
import { useOnboarding } from '../../hooks/useOnboarding';
import { useTypingTest } from '../../hooks/useTypingTest';

import type { OpenChallenge } from '../../types/challenge';

interface ChallengeTestProps {
  challenge: OpenChallenge;
  insteadOfReady: React.ReactNode;
}

export const ChallengeTest: React.FC<ChallengeTestProps> = ({ challenge, insteadOfReady }) => {
  const test = useTypingTest(challenge);
  useMarkSeen(challenge.rematch ? challenge.id : null);
  const meet = useOnboarding((state) => state.meet);
  const navigate = useNavigate();
  const { phase, result, retrySave } = test;
  if (insteadOfReady && phase === 'ready') return insteadOfReady;

  return (
    <TestPage name="Challenge" test={test} shown view={result ? 'results' : 'test'}>
      {result ? (
        <Results result={result} onNext={() => navigate('/')} onMeetFirstCat={meet} onRetry={retrySave} />
      ) : (
        <TestView test={test} stage={null} shown />
      )}
    </TestPage>
  );
};
