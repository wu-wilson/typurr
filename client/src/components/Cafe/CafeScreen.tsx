import React from 'react';

import { CafeEmpty } from './CafeEmpty';
import { CafeMain } from './CafeMain';
import { NotMetPage } from '../CatDetail/NotMet';
import { PageLayout } from '../common/PageLayout';
import { StarterFlow } from '../Onboarding/StarterFlow';

import { useBreakpoint } from '../../hooks/useBreakpoint';
import { useCafeGrid } from '../../hooks/useCafeGrid';
import { useCafeReturn, useNotMet } from '../../hooks/useCafeNav';
import { usePlayer } from '../../store/player';

import { catName } from '../../constants/cats';

interface CafeScreenProps {
  open?: string | null;
}

export const CafeScreen: React.FC<CafeScreenProps> = ({ open = null }) => {
  const phone = useBreakpoint() === 'phone';
  const empty = usePlayer((state) => state.cats.length === 0);
  const grid = useCafeGrid();
  const notMet = useNotMet(open);
  const title = open ? catName(open) : 'Cafe';
  useCafeReturn(open);

  if (phone && notMet.open !== null) return <NotMetPage id={notMet.open} onClose={notMet.close} />;

  return (
    <PageLayout title={title}>
      {empty ? <CafeEmpty /> : <CafeMain grid={grid} open={open} notMet={notMet} />}
      <StarterFlow />
    </PageLayout>
  );
};
