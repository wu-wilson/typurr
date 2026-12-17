import React, { memo } from 'react';

import { BoxRow } from './BoxRow';
import { Halfway } from './Halfway';
import { PickCat } from './PickCat';
import { Welcome } from './Welcome';
import { Shelf } from '../Test/Shelf';

import { useOnboarding, useOnboardingStage } from '../../hooks/useOnboarding';

/**
 * The onboarding's current stage, memoized so a keystroke in the test under the shelf doesn't redraw it.
 * @returns The stage, or nothing once onboarding is over
 */
const OnboardingView: React.FC = () => {
  const stage = useOnboardingStage();
  const left = useOnboarding((state) => state.left);

  return (
    <>
      {stage === 'welcome' && <Welcome />}
      {stage === 'halfway' && <Halfway />}
      {/* The box opening has gone from the shelf into the reveal, and the rest wait where they stood. */}
      {stage === 'reveal' && <Shelf art={<BoxRow count={left} />} />}
      {stage === 'pick' && <PickCat />}
    </>
  );
};

/**
 * The three box onboarding on the test screen: the welcome, Unlock the next cat or the boxes waiting, then the pick.
 * @returns The onboarding's current stage, or nothing once it's over
 */
export const Onboarding = memo(OnboardingView);
