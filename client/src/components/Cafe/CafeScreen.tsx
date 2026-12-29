import React from 'react';

import { CafeEmpty } from './CafeEmpty';
import { CafeMain } from './CafeMain';
import { NotMetPage } from '../CatDetail/NotMet';
import { PageLayout } from '../common/PageLayout';
import { StarterFlow } from '../Onboarding/StarterFlow';
import { SignInPage } from '../SignIn/SignInPage';

import { useBreakpoint } from '../../hooks/useBreakpoint';
import { useCafeGrid } from '../../hooks/useCafeGrid';
import { useCafeReturn, useNotMet } from '../../hooks/useCafeNav';
import { usePlayer } from '../../store/player';

import { catName } from '../../constants/cats';

interface CafeProps {
  open: string | null;
}

const Cafe: React.FC<CafeProps> = ({ open }) => {
  const phone = useBreakpoint() === 'phone';
  const empty = usePlayer((state) => state.cats.length === 0);
  const grid = useCafeGrid();
  const notMet = useNotMet(open);
  const title = open ? catName(open) : 'Cafe';
  useCafeReturn(open);

  if (phone && notMet.open !== null) return <NotMetPage id={notMet.open} onClose={notMet.close} />;

  return (
    <PageLayout title={title} notices={false}>
      {empty ? <CafeEmpty /> : <CafeMain grid={grid} open={open} notMet={notMet} />}
      <StarterFlow />
    </PageLayout>
  );
};

interface CafeScreenProps {
  open?: string | null;
}

export const CafeScreen: React.FC<CafeScreenProps> = ({ open = null }) => {
  const signedIn = usePlayer((state) => state.auth === 'signedIn');
  const sub = usePlayer((state) => state.sub);
  return signedIn ? <Cafe key={sub} open={open} /> : <SignInPage title="Cafe" line="Your cats live in your account. Sign in to see them." />;
};
