import React, { useLayoutEffect } from 'react';
import { Navigate, useParams } from 'react-router';

import { CAFE_SIGN_IN, CafeScreen } from './CafeScreen';
import { CatPage } from '../CatDetail/CatPage';
import { SignInPage } from '../SignIn/SignInPage';

import { useBreakpoint } from '../../hooks/useBreakpoint';
import { useCafeGrid } from '../../hooks/useCafeGrid';
import { dismissNotMet } from '../../hooks/useCafeNav';
import { usePlayer } from '../../store/player';

import { CAST_BY_ID } from '../../constants/cats';

/**
 * A phone's page for a cat, with the cafe grid's order for previous and next.
 * @param props - The cat
 * @returns The page
 */
const PhoneCat: React.FC<{ id: string }> = ({ id }) => {
  const { order } = useCafeGrid();
  return <CatPage id={id} order={order} />;
};

/**
 * The cafe and each cat's page as one route, so a page opening beside the grid never draws the cafe again.
 * @returns The cafe, the cat's page, the sign in page, or a redirect to the cafe
 */
export const CafeRoute: React.FC = () => {
  const { cat } = useParams();
  const signedIn = usePlayer((state) => state.auth === 'signedIn');
  const sub = usePlayer((state) => state.sub);
  const met = usePlayer((state) => state.cats.some((owned) => owned.id === cat));
  const phone = useBreakpoint() === 'phone';

  // `NotMet` lives at `/cafe`, so a cat's page takes its place however it opens, as from the room, Back or Forward.
  useLayoutEffect(() => {
    if (cat) dismissNotMet();
  }, [cat]);

  if (cat === undefined) return <CafeScreen />;
  // A guest keeps the address, so signing in opens the cat.
  if (!signedIn) return <SignInPage title="Cafe" line={CAFE_SIGN_IN} />;
  // Only cats you've met have a page, so an unmet cat stays a surprise.
  if (!met || !CAST_BY_ID.has(cat)) return <Navigate to="/cafe" replace />;

  // Another account gets a phone's page fresh, as the cafe does.
  return phone ? <PhoneCat key={sub} id={cat} /> : <CafeScreen open={cat} />;
};
