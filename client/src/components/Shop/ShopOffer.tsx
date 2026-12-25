import React, { useEffect, useId, useRef } from 'react';

import { Odds } from './Odds';
import { Held, Price, ShopCard } from './ShopCard';
import { Button } from '../common/Button';
import { LiveRegion } from '../common/LiveRegion';
import { LoadingLine } from '../common/LoadingLine';
import { Message } from '../common/Message';

import { useAfterDelay } from '../../hooks/useAfterDelay';
import { useIntoView } from '../../hooks/useIntoView';
import { usePlayer } from '../../store/player';

import { isFocusLost } from '../../lib/focus';
import { counted } from '../../lib/format';

import { ANNOUNCE_DELAY_MS } from '../../constants/config';
import { BOX_COST, KIBBLE_PER_TEST } from '../../constants/economy';

import type { ShopBoxState } from '../../hooks/useShopBox';
import type { ByRarity, Shop } from '../../types/api';

/** How kibble is earned, under the button. A phone leaves it out. */
const EARN_NOTE = <p className="mt-2.5 text-caption text-ink-3 max-md:hidden">Your first five tests each day earn {KIBBLE_PER_TEST} kibble.</p>;

interface BalanceProps {
  /** A box's price. */
  cost: number;
}

/**
 * What you have and what's left after, or how far off you are in kibble and in earning tests.
 * @param props - A box's price
 * @returns The line
 */
const Balance: React.FC<BalanceProps> = ({ cost }) => {
  const kibble = usePlayer((state) => state.kibble);
  const earnsLeft = usePlayer((state) => state.earnsLeftToday);
  const short = cost - kibble;
  const tests = Math.ceil(short / KIBBLE_PER_TEST);

  return (
    <p className="mt-1.5 text-pretty text-ui text-ink-2">
      {short <= 0 ? (
        `You have ${kibble}, so ${kibble - cost} left after.`
      ) : (
        <>
          You have {kibble}. <b className="font-medium text-ink">{short} more</b> to go, about {counted(tests, 'test')}
          {earnsLeft === 0 ? ', starting tomorrow' : ''}.
        </>
      )}
    </p>
  );
};

/**
 * Quiet bars where the price, the line, the button and the note go, so the card is already its final height.
 * @returns The bars, the line and the note held unseen under theirs at the height they load to, where a load past a
 *   second says the box is on its way in the line's place
 */
const Skeleton: React.FC = () => (
  <div>
    <span aria-hidden="true" className="mt-2.5 block h-9 w-[150px] rounded-xs bg-wash max-md:h-8" />
    <Held line={<Balance cost={BOX_COST} />}>
      <LoadingLine className="peer">Getting the box ready</LoadingLine>
      <span aria-hidden="true" className="mt-0.5 block h-4 w-[220px] rounded-xs bg-wash peer-not-empty:hidden" />
    </Held>
    <span aria-hidden="true" className="mt-[18px] block h-[42px] rounded bg-wash max-md:mt-3.5" />
    <Held line={EARN_NOTE}>
      <span aria-hidden="true" className="mt-px block h-3.5 w-[260px] rounded-xs bg-wash max-md:hidden" />
    </Held>
  </div>
);

interface ShopOfferProps {
  /** The shop, or null until a load answers and after one that didn't. */
  shop: Shop | null;
  /** Cats not met yet, per rarity: the shop's, or the account's own count until it answers. */
  left: ByRarity;
  /** Why the shop didn't load, in the player's words. */
  error: string | null;
  /** Loads the shop again. */
  onRetry: () => void;
  box: ShopBoxState;
  onOpen: () => void;
}

/**
 * The shop's card with a box for sale: its price, what you'd have left, one button that names the deal, and the odds.
 * @param props - The shop and the cats left, why it didn't load and a retry, the box's state and what opens it
 * @returns The card, held in shape by quiet bars while the shop loads, with any failure said in place
 */
export const ShopOffer: React.FC<ShopOfferProps> = ({ shop, left, error, onRetry, box, onOpen }) => {
  // The balance is the account's, so it follows a test or a box at once.
  const kibble = usePlayer((state) => state.kibble);
  const afford = shop !== null && kibble >= shop.cost;
  // The reveal holds the page inert until it has gone, so the line comes a beat later, or a screen reader wouldn't read
  // it.
  const failed = useAfterDelay(shop !== null && box.status === 'failed', ANNOUNCE_DELAY_MS);
  const loadFailed = shop === null && error !== null;
  // In a short window the line lands below the fold as the reveal closes, so it comes into view.
  const failedRef = useIntoView(failed);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const loadAgainRef = useRef<HTMLButtonElement>(null);
  const offerId = useId();

  // A load that fails takes the offer with it, so focus that fell from its button goes to Try again.
  useEffect(() => {
    if (loadFailed && isFocusLost()) loadAgainRef.current?.focus();
  }, [loadFailed]);

  // Each Try again goes as it tries, so focus moves first: to the offer's button, where the reveal hands it back, or to
  // the card's heading while the shop loads again.
  const handleOpenAgain = (): void => {
    document.getElementById(offerId)?.focus({ preventScroll: true });
    onOpen();
  };
  const handleLoadAgain = (): void => {
    headingRef.current?.focus();
    onRetry();
  };

  const offer = (
    <>
      <h2 ref={headingRef} tabIndex={-1} className="text-headline focus:no-ring max-md:text-[22px]">
        A new cat
      </h2>
      {shop ? (
        <>
          <Price kibble={shop.cost} />
          <Balance cost={shop.cost} />
          {/* Resting rather than disabled, so focus has somewhere to return once a reveal spends the kibble. The label
              centers in the full width, and its small side padding keeps it inside the card's own on a 320px phone. */}
          <Button id={offerId} size="lg" full aria-disabled={!afford} onClick={afford ? onOpen : undefined} className="mt-[18px] px-2 max-md:mt-3.5">
            {afford ? `Unlock a new cat for ${shop.cost} kibble` : `${shop.cost - kibble} more kibble`}
          </Button>
          {EARN_NOTE}
        </>
      ) : (
        !error && <Skeleton />
      )}
      <LiveRegion ref={failedRef}>
        {failed && (
          <Message title="The box didn't open." action={<Button variant="secondary" size="sm" onClick={handleOpenAgain}>Try again</Button>} className="mt-3">
            Your kibble is safe. Try again won't charge you twice.
          </Message>
        )}
        {loadFailed && (
          <Message title={error} action={<Button ref={loadAgainRef} variant="secondary" size="sm" onClick={handleLoadAgain}>Try again</Button>} className="mt-3">
            Your kibble is safe.
          </Message>
        )}
      </LiveRegion>
    </>
  );
  // The odds hold their rows' place while the shop loads, and step aside with the offer when it didn't load.
  const odds = loadFailed ? null : <Odds odds={shop?.odds ?? null} left={left} />;

  return <ShopCard allMet={false} left={offer} right={odds} />;
};
