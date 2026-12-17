import React from 'react';

import { CafeEmpty } from './CafeEmpty';
import { CafeMain } from './CafeMain';
import { NotMet } from '../CatDetail/NotMet';
import { PageLayout } from '../common/PageLayout';
import { StarterFlow } from '../Onboarding/StarterFlow';
import { SignInPage } from '../SignIn/SignInPage';

import { useBreakpoint } from '../../hooks/useBreakpoint';
import { useCafeGrid } from '../../hooks/useCafeGrid';
import { useCafeReturn, useNotMet } from '../../hooks/useCafeNav';
import { usePlayer } from '../../store/player';

import { CAST_BY_ID } from '../../constants/cats';

/** The line for the cafe and a cat's page, shown to a guest. */
export const CAFE_SIGN_IN = 'Your cats live in your account. Sign in to see them.';

interface CafeProps {
  /** The cat whose page is open beside the grid, as `/cafe/:cat` shows it from desktop up. */
  open: string | null;
}

/**
 * The signed in cafe: the starter boxes before the first cat, and the room and the grid after.
 * @param props - The cat whose page is open beside the grid, if any
 * @returns The cafe, or on a phone the page of a locked cat while one is open
 */
const Cafe: React.FC<CafeProps> = ({ open }) => {
  const phone = useBreakpoint() === 'phone';
  const empty = usePlayer((state) => state.cats.length === 0);
  const grid = useCafeGrid();
  const notMet = useNotMet(open);
  // A cat's page beside the grid names the screen, as a phone's page does, so moving between cats is announced by name.
  const title = (open && CAST_BY_ID.get(open)?.name) || 'Cafe';
  useCafeReturn();

  if (phone && notMet.open !== null) return <NotMet id={notMet.open} phone onClose={notMet.close} />;

  return (
    // The cafe places its own lines, under its title row from desktop up and under the room on a phone, and its own end
    // spacing.
    <PageLayout title={title} notices={false}>
      {empty ? <CafeEmpty /> : <CafeMain grid={grid} open={open} notMet={notMet} />}
      <StarterFlow />
    </PageLayout>
  );
};

interface CafeScreenProps {
  /** The cat whose page is open beside the grid, as `/cafe/:cat` shows it from desktop up. */
  open?: string | null;
}

/**
 * The cafe: the room band where the cats who are out act, over every cat's grid, or the sign in page for a guest.
 * @param props - The cat whose page is open, if any
 * @returns The cafe screen
 */
export const CafeScreen: React.FC<CafeScreenProps> = ({ open = null }) => {
  const signedIn = usePlayer((state) => state.auth === 'signedIn');
  const sub = usePlayer((state) => state.sub);
  // Another account, signed in from another tab, gets the cafe fresh, so no line from the last one carries over.
  return signedIn ? <Cafe key={sub} open={open} /> : <SignInPage title="Cafe" line={CAFE_SIGN_IN} />;
};
