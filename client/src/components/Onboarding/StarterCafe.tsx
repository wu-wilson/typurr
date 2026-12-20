import React from 'react';

import { Button } from '../common/Button';
import { Notices } from '../Notices/Notices';
import { CafeRoom } from '../Room/CafeRoom';

import { useBreakpoint } from '../../hooks/useBreakpoint';
import { useOnboarding } from '../../hooks/useOnboarding';

import { STARTER_BOXES } from '../../constants/economy';

interface StarterCafeProps {
  /** The line beside the button: a heading and what's waiting, like The cafe's empty. */
  children: React.ReactNode;
}

/**
 * The cafe's and shop's gray room with the starter boxes before the first cat, a line, and Unlock your first cat.
 * @param props - The line
 * @returns The room with the page's lines over it from desktop up and under it on a phone, where it meets the top bar,
 *   then the line and the button
 */
export const StarterCafe: React.FC<StarterCafeProps> = ({ children }) => {
  const phone = useBreakpoint() === 'phone';
  // The screen renders `StarterFlow` itself, so the reveal stays open as the first cat arrives and this gives way.
  const reveal = useOnboarding((state) => state.reveal);
  // The box opening goes into the reveal, and the rest wait where they stood, as on the words card's shelf.
  const boxes = useOnboarding((state) => (state.revealing ? state.left : STARTER_BOXES));
  const notices = <Notices spacing="pt-4" />;

  return (
    <>
      {!phone && notices}
      <CafeRoom cats={[]} boxes={boxes} />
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
