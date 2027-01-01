import React, { useLayoutEffect } from 'react';
import { Navigate, useParams } from 'react-router';

import { CafeScreen } from './CafeScreen';
import { CatPage } from '../CatDetail/CatPage';
import { SignedIn } from '../SignIn/SignedIn';

import { useBreakpoint } from '../../hooks/useBreakpoint';
import { useCafeGrid } from '../../hooks/useCafeGrid';
import { dismissNotMet, useCatReturn } from '../../hooks/useCafeNav';
import { usePlayer } from '../../store/player';

import { CAST_BY_ID } from '../../constants/cats';

const PhoneCat: React.FC<{ id: string }> = ({ id }) => {
  const { order } = useCafeGrid();
  useCatReturn(id);
  return <CatPage id={id} order={order} />;
};

const CafePage: React.FC = () => {
  const { cat } = useParams();
  const met = usePlayer((state) => state.cats.some((owned) => owned.id === cat));
  const phone = useBreakpoint() === 'phone';

  useLayoutEffect(() => {
    if (cat) dismissNotMet();
  }, [cat]);

  if (cat === undefined) return <CafeScreen />;
  if (!met || !CAST_BY_ID.has(cat)) return <Navigate to="/cafe" replace />;

  return phone ? <PhoneCat id={cat} /> : <CafeScreen open={cat} />;
};

export const CafeRoute: React.FC = () => <SignedIn page={CafePage} title="Cafe" line="Your cats live in your account. Sign in to see them." />;
