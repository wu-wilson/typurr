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

/**
 * Counts the cats not met yet by rarity, from the account's own cats.
 * @param cats - The cats met
 * @returns How many of each rarity are left
 */
function countUnmet(cats: readonly OwnedCat[]): ByRarity {
  const met = new Set(cats.map((cat) => cat.id));
  const left: ByRarity = { common: 0, rare: 0, legendary: 0 };
  for (const cat of CAST) if (!met.has(cat.id)) left[cat.rarity] += 1;
  return left;
}

/**
 * The box for sale, or every cat unlocked, on one card centered under the header, and the reveal while a box opens.
 * @returns The card and the reveal
 */
const ShopMain: React.FC = () => {
  const { shop, left: shopLeft, error, retry } = useShop();
  const { box, open, close } = useShopBox();
  const cats = usePlayer((state) => state.cats);
  // The shop's count once it answers. Until then, and again once a cat is met, the account's own cats say what's left,
  // so the card that loads is the one already showing, with as many odds rows.
  const left = useMemo(() => shopLeft ?? countUnmet(cats), [shopLeft, cats]);
  const allMet = left.common + left.rare + left.legendary === 0;
  const today = useToday();

  // The balance says when kibble can be earned again, so it follows the day on a page left open past midnight.
  useEffect(readNewDay, [today]);

  // The last cat met takes the offer away, so focus that fell from its button goes to `main`.
  useEffect(() => {
    if (allMet && isFocusLost()) focusMain();
  }, [allMet]);

  return (
    <>
      <h1 className="sr-only max-md:hidden">Shop</h1>
      {/* 40px kept free below (16 on a phone), and 110px down its block so what stands on the card has room. */}
      <div className="flex flex-1 flex-col pb-10 max-md:pb-4">
        <div className="my-auto pt-[110px]">{allMet ? <AllMet /> : <ShopOffer shop={shop} left={left} error={error} onRetry={retry} box={box} onOpen={open} />}</div>
      </div>
      {box.status === 'opening' && <ShopReveal cat={box.cat} onClose={close} />}
    </>
  );
};

/**
 * The signed in shop: the starter boxes before the first cat, then the box for sale, loaded only once it shows.
 * @returns The shop's page
 */
const ShopPage: React.FC = () => {
  const hasCats = usePlayer((state) => state.cats.length > 0);

  // Before the first cat the gray room places the page's message itself, as the cafe's does.
  return (
    <PageLayout title="Shop" notices={hasCats} className={hasCats ? '' : 'pb-10'}>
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

/**
 * The shop, where kibble becomes a new cat.
 * @returns The shop's card, the gray room with the starter boxes before the first cat, or a guest's sign in page
 */
export const ShopScreen: React.FC = () => {
  const signedIn = usePlayer((state) => state.auth === 'signedIn');
  return signedIn ? <ShopPage /> : <SignInPage title="Shop" line="Kibble lives in your account. Sign in to start earning it." />;
};
