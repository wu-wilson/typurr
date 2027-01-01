import React, { useEffect } from 'react';

import { outcomeOf } from './outcome';
import { TestPage } from '../Test/TestPage';
import { TestView } from '../Test/TestView';

import { useMarkSeen } from '../../hooks/useChallengeNews';
import { useNextTest } from '../../hooks/useNextTest';
import { useTypingTest } from '../../hooks/useTypingTest';
import { usePlayer } from '../../store/player';
import { useTestOptions } from '../../store/test';

import type { OpenChallenge } from '../../types/challenge';

interface ChallengeTestProps {
  challenge: OpenChallenge;
  insteadOfReady: React.ReactNode;
}

export const ChallengeTest: React.FC<ChallengeTestProps> = ({ challenge, insteadOfReady }) => {
  const test = useTypingTest(challenge);
  useMarkSeen(challenge.rematch ? challenge.id : null);
  const sub = usePlayer((state) => state.sub);
  const nextTest = useNextTest();
  const endRematch = useTestOptions((state) => state.endRematch);
  const { phase, result } = test;

  useEffect(() => {
    if (challenge.rematch) endRematch();
  }, [challenge, endRematch]);

  if (insteadOfReady && phase === 'ready') return insteadOfReady;
  const outcome = result && outcomeOf(result, sub);

  return (
    <TestPage name="Challenge" test={test} outcome={outcome} shown onNext={nextTest}>
      <TestView test={test} stage={null} shown />
    </TestPage>
  );
};
