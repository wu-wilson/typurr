import React from 'react';
import { useLocation, useNavigate } from 'react-router';
import { useShallow } from 'zustand/react/shallow';

import { Button } from '../common/Button';
import { Reveal } from '../Reveal/Reveal';

import { useLookWipe } from '../../hooks/useLookWipe';
import { useOnboarding, useStarterScreen } from '../../hooks/useOnboarding';
import { useUi } from '../../store/ui';

import { catName } from '../../constants/cats';
import { STARTER_BOXES } from '../../constants/economy';

import type { ScreenPoint } from '../../lib/geometry';

interface StuckProps {
  /** Which starter box is stuck, 1 to 3. */
  box: number;
}

/**
 * The stuck box, in the reveal's card: what happened, that the cat is safe, Try again, and typing one tap away.
 * @param props - Which box is stuck
 * @returns The message and its buttons
 */
const Stuck: React.FC<StuckProps> = ({ box }) => {
  const next = useOnboarding((state) => state.next);
  const stop = useOnboarding((state) => state.stop);
  const wait = useOnboarding((state) => state.wait);
  const navigate = useNavigate();
  const { pathname } = useLocation();

  // Past the first box the boxes left wait, so the halfway lines don't stand between it and the test, and from the cafe
  // or the shop it goes to Type.
  const handleStartTyping = (): void => {
    stop();
    if (box > 1) wait();
    if (pathname !== '/') navigate('/');
  };

  return (
    <>
      <h2 className="text-message">This box is stuck</h2>
      <p className="mt-1 text-pretty text-small text-ink-3">It wouldn't open this time. Your cat is safe inside.</p>
      <div className="mt-5 flex flex-col gap-2.5 md:flex-row md:flex-wrap md:justify-center">
        <Button size="lg" onClick={next}>
          Try again
        </Button>
        <Button size="lg" variant="ghost" onClick={handleStartTyping}>
          Start typing instead
        </Button>
      </div>
    </>
  );
};

/**
 * The starter boxes' reveal, like the shop's: each cat repaints the page, then Unlock the next cat or the pick.
 * @returns The starter reveal, or nothing
 */
export const StarterFlow: React.FC = () => {
  const { revealing, turn, box, left, cat, stuck, next, stop, pick } = useOnboarding(
    useShallow(({ revealing, turn, box, left, cat, stuck, next, stop, pick }) => ({ revealing, turn, box, left, cat, stuck, next, stop, pick })),
  );
  const setPreviewCat = useUi((state) => state.setPreviewCat);
  const wipe = useLookWipe();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  useStarterScreen();
  if (!revealing) return null;
  // The boxes run out before the third once every cat is met.
  const last = left === 0;

  // A wipe starts a moment later, so one whose reveal has closed meanwhile, as Back closes it, changes nothing.
  const handleOut = (origin: ScreenPoint | null): void =>
    wipe(() => {
      if (useOnboarding.getState().revealing) setPreviewCat(cat);
    }, origin);
  const handlePick = (): void => {
    pick();
    if (pathname !== '/') navigate('/');
  };

  return (
    <Reveal
      key={turn}
      cat={cat}
      stuck={stuck && <Stuck box={box} />}
      step={`${box} of ${STARTER_BOXES}`}
      line={`${cat ? catName(cat) : ''} brought their colors.`}
      actions={
        <Button size="lg" onClick={last ? handlePick : next}>
          {last ? 'Pick who sits with you' : 'Unlock the next cat'}
        </Button>
      }
      onEscape={stop}
      onOut={handleOut}
    />
  );
};
