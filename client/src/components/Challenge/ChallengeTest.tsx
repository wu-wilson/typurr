import React, { useEffect } from 'react';

import { TestPage } from '../Test/TestPage';
import { TestView } from '../Test/TestView';

import { useMarkSeen } from '../../hooks/useChallengeNews';
import { useNextTest } from '../../hooks/useNextTest';
import { useTypingTest } from '../../hooks/useTypingTest';
import { useTestOptions } from '../../store/test';

import type { OpenChallenge } from '../../types/challenge';

interface ChallengeTestProps {
  challenge: OpenChallenge;
  insteadOfReady: React.ReactNode;
}

export const ChallengeTest: React.FC<ChallengeTestProps> = ({ challenge, insteadOfReady }) => {
  const test = useTypingTest(challenge);
  useMarkSeen(challenge.rematch ? challenge.id : null);
  const nextTest = useNextTest();
  const endRematch = useTestOptions((state) => state.endRematch);

  useEffect(() => {
    if (challenge.rematch) endRematch();
  }, [challenge, endRematch]);

  if (insteadOfReady && test.phase === 'ready') return insteadOfReady;

  return (
    <TestPage name="Challenge" test={test} shown onNext={nextTest}>
      <TestView test={test} stage={null} shown />
    </TestPage>
  );
};
