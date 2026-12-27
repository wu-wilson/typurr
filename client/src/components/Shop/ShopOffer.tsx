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

const EARN_NOTE = <p className="mt-2.5 text-caption text-ink-3 max-md:hidden">Your first five tests each day earn {KIBBLE_PER_TEST} kibble.</p>;

interface BalanceProps {
  cost: number;
}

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
  shop: Shop | null;
  left: ByRarity;
  error: string | null;
  onRetry: () => void;
  box: ShopBoxState;
  onOpen: () => void;
}

export const ShopOffer: React.FC<ShopOfferProps> = ({ shop, left, error, onRetry, box, onOpen }) => {
  const kibble = usePlayer((state) => state.kibble);
  const afford = shop !== null && kibble >= shop.cost;
  const openFailed = useAfterDelay(shop !== null && box.status === 'failed', ANNOUNCE_DELAY_MS);
  const loadFailed = shop === null && error !== null;
  const openFailedRef = useIntoView(openFailed);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const loadAgainRef = useRef<HTMLButtonElement>(null);
  const offerId = useId();

  useEffect(() => {
    if (loadFailed && isFocusLost()) loadAgainRef.current?.focus();
  }, [loadFailed]);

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
          <Button id={offerId} size="lg" full aria-disabled={!afford} onClick={afford ? onOpen : undefined} className="mt-[18px] px-2 max-md:mt-3.5">
            {afford ? `Unlock a new cat for ${shop.cost} kibble` : `${shop.cost - kibble} more kibble`}
          </Button>
          {EARN_NOTE}
        </>
      ) : (
        !error && <Skeleton />
      )}
      <LiveRegion ref={openFailedRef}>
        {openFailed && (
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
  const odds = loadFailed ? null : <Odds odds={shop?.odds ?? null} left={left} />;

  return <ShopCard allMet={false} left={offer} right={odds} />;
};
