import React, { memo } from 'react';

import { Halfway } from './Halfway';
import { PickCat } from './PickCat';
import { Welcome } from './Welcome';
import { BoxRow } from '../common/BoxRow';
import { Shelf } from '../Test/Shelf';

import { useOnboarding, useOnboardingStage } from '../../hooks/useOnboarding';

const OnboardingView: React.FC = () => {
  const stage = useOnboardingStage();
  const left = useOnboarding((state) => state.left);

  return (
    <>
      {stage === 'welcome' && <Welcome />}
      {stage === 'halfway' && <Halfway />}
      {stage === 'reveal' && <Shelf art={<BoxRow count={left} />} />}
      {stage === 'pick' && <PickCat />}
    </>
  );
};

export const Onboarding = memo(OnboardingView);
