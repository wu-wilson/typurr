import React from 'react';

import { Button } from '../common/Button';
import { Notices } from '../Notices/Notices';
import { CafeRoom } from '../Room/CafeRoom';

import { useBreakpoint } from '../../hooks/useBreakpoint';
import { useOnboarding } from '../../hooks/useOnboarding';

import { STARTER_BOXES } from '../../constants/economy';

interface StarterCafeProps {
  children: React.ReactNode;
}

export const StarterCafe: React.FC<StarterCafeProps> = ({ children }) => {
  const phone = useBreakpoint() === 'phone';
  const reveal = useOnboarding((state) => state.reveal);
  const boxes = useOnboarding((state) => (state.revealing ? state.left : STARTER_BOXES));
  const notices = <Notices spacing="pt-4" />;

  return (
    <>
      {!phone && notices}
      <CafeRoom boxes={boxes} />
      {phone && notices}
      <div className="mt-5 flex flex-col gap-4 md:mt-[18px] md:flex-row md:items-center md:justify-between md:gap-5">
        <div className="flex flex-col gap-0.5">{children}</div>
        <Button size="lg" full className="md:w-auto" onClick={reveal}>
          Unlock your first cat
        </Button>
      </div>
    </>
  );
};
