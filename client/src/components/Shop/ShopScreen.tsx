import React, { useEffect, useMemo } from 'react';

import { AllMet } from './AllMet';
import { ShopOffer } from './ShopOffer';
import { ShopReveal } from './ShopReveal';
import { PageLayout } from '../common/PageLayout';
import { StarterCafe } from '../Onboarding/StarterCafe';
import { StarterFlow } from '../Onboarding/StarterFlow';
import { SignInPage } from '../SignIn/SignInPage';

import { useShop } from '../../hooks/useShop';
import { useShopBox } from '../../hooks/useShopBox';
import { useToday } from '../../hooks/useToday';
import { readNewDay, usePlayer } from '../../store/player';

import { focusMain, isFocusLost } from '../../lib/focus';

import { CAST } from '../../constants/cats';

import type { ByRarity } from '../../types/api';
import type { OwnedCat } from '../../types/cat';

function countUnmet(cats: readonly OwnedCat[]): ByRarity {
  const met = new Set(cats.map((cat) => cat.id));
  const left: ByRarity = { common: 0, rare: 0, legendary: 0 };
  for (const cat of CAST) if (!met.has(cat.id)) left[cat.rarity] += 1;
  return left;
}

const ShopMain: React.FC = () => {
  const { shop, left: shopLeft, error, retry } = useShop();
  const { box, open, close } = useShopBox();
  const cats = usePlayer((state) => state.cats);
  const left = useMemo(() => shopLeft ?? countUnmet(cats), [shopLeft, cats]);
  const allMet = left.common + left.rare + left.legendary === 0;
  const today = useToday();

  useEffect(readNewDay, [today]);

  useEffect(() => {
    if (allMet && isFocusLost()) focusMain();
  }, [allMet]);

  return (
    <>
      <h1 className="sr-only max-md:hidden">Shop</h1>
      <div className="flex flex-1 flex-col pb-10 max-md:pb-4">
        <div className="my-auto pt-[110px]">{allMet ? <AllMet /> : <ShopOffer shop={shop} left={left} error={error} onRetry={retry} box={box} onOpen={open} />}</div>
      </div>
      {box.status === 'opening' && <ShopReveal cat={box.cat} onClose={close} />}
    </>
  );
};

const ShopPage: React.FC = () => {
  const hasCats = usePlayer((state) => state.cats.length > 0);

  return (
    <PageLayout title="Shop" showNotices={hasCats} className={hasCats ? '' : 'pb-10'}>
      {hasCats ? (
        <ShopMain />
      ) : (
        <>
          <h1 className="mt-7 hidden text-title md:block">Shop</h1>
          <StarterCafe>
            <h2 className="text-message">Three cats are waiting for you</h2>
            <p className="text-pretty text-small text-ink-3">The first three are on the house (they insisted).</p>
          </StarterCafe>
        </>
      )}
      <StarterFlow />
    </PageLayout>
  );
};

export const ShopScreen: React.FC = () => {
  const signedIn = usePlayer((state) => state.auth === 'signedIn');
  const sub = usePlayer((state) => state.sub);
  return signedIn ? <ShopPage key={sub} /> : <SignInPage title="Shop" line="Kibble lives in your account. Sign in to start earning it." />;
};
