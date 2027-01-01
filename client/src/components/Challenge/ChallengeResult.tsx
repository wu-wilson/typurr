import React, { useRef } from 'react';

import { OutcomeCard } from './OutcomeCard';
import { RematchButton } from './RematchButton';
import { PageLayout } from '../common/PageLayout';
import { ResultLayout } from '../Results/ResultLayout';

import { useNextTest } from '../../hooks/useNextTest';

import type { DoneChallenge } from '../../types/challenge';

interface ChallengeResultProps {
  challenge: DoneChallenge;
}

export const ChallengeResult: React.FC<ChallengeResultProps> = ({ challenge }) => {
  const nextTest = useNextTest();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const { kind, you } = challenge;
  const image = { wpm: you.wpm, accuracy: you.accuracy, kind, best: false, catId: you.catId, finishedAt: null };

  return (
    <PageLayout title="Challenge" phoneBar="brand">
      <h1 className="sr-only">Challenge</h1>
      <div className="flex flex-1 flex-col justify-center pb-4 md:pb-10">
        <ResultLayout image={image} catPerched headingRef={headingRef} onNext={nextTest} action={<RematchButton challenge={challenge} />}>
          <OutcomeCard challenge={challenge} />
        </ResultLayout>
      </div>
    </PageLayout>
  );
};
