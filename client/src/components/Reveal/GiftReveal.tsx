import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';

import { GiftFlight } from './GiftFlight';
import { GiftRays } from './GiftRays';
import { GiftTile } from './GiftTile';
import { SLOW_LINE, SLOW_MS } from './Reveal';
import { REVEAL_SCALE, RevealShell } from './RevealShell';
import { Button } from '../common/Button';
import { CatPerch } from '../common/CatPerch';
import { CatSprite } from '../common/CatSprite';
import { LiveRegion } from '../common/LiveRegion';
import { Message } from '../common/Message';
import { GIFT_FAILED } from '../Notices/copy';

import { useAfterDelay } from '../../hooks/useAfterDelay';
import { useGiftCard } from '../../hooks/useGiftCard';
import { useGiftReveal } from '../../hooks/useGiftReveal';
import { useIntoView } from '../../hooks/useIntoView';
import { useTouch } from '../../hooks/useTouch';
import { usePlayer } from '../../store/player';

import { GIFT_BEATS } from '../../constants/animations';

import type { Gift } from '../../types/api';

interface GiftCardProps {
  gift: Gift;
}

const GiftCard: React.FC<GiftCardProps> = ({ gift }) => {
  const dialogRef = useRef<HTMLDivElement>(null);
  const glyphRef = useRef<HTMLSpanElement>(null);
  const hintRef = useRef<HTMLButtonElement>(null);
  const retryRef = useRef<HTMLButtonElement>(null);
  const headingId = useId();
  const worn = usePlayer((state) => state.worn);
  const press = useTouch() ? 'Tap' : 'Click';
  const { done, skipped, skip, more, failed, claiming, closing, next, collect } = useGiftCard(gift, glyphRef);
  const slow = useAfterDelay(claiming, SLOW_MS);
  const [cheeringFor, setCheeringFor] = useState<number | null>(null);
  useEffect(() => {
    const onceSitting = window.setTimeout(() => setCheeringFor(gift.id));
    return () => window.clearTimeout(onceSitting);
  }, [gift.id]);

  useLayoutEffect(() => {
    dialogRef.current?.scrollTo(0, 0);
  }, [gift.id]);

  useEffect(() => {
    if (failed) {
      retryRef.current?.focus({ preventScroll: true });
      return;
    }
    if (!done) {
      dialogRef.current?.focus({ preventScroll: true });
      return;
    }
    hintRef.current?.focus({ preventScroll: true });
    hintRef.current?.scrollIntoView({ block: 'nearest' });
  }, [done, failed, claiming, gift.id]);

  const lineRef = useIntoView(failed ? 'failed' : slow);

  const [announced, setAnnounced] = useState<number | null>(null);
  useEffect(() => {
    if (done && !claiming && !failed) setAnnounced(gift.id);
  }, [done, claiming, failed, gift.id]);

  const handleContinue = more ? next : collect;
  let handlePress: (() => void) | undefined;
  if (!done && !failed) handlePress = skip;
  else if (!claiming && !closing) handlePress = handleContinue;

  return (
    <RevealShell
      dialogRef={dialogRef}
      labelledBy={headingId}
      onPress={handlePress}
      tall
      onEscape={collect}
      announce={announced === gift.id ? `${gift.amount} kibble.${gift.message ? ` ${gift.message}` : ''}` : ''}
      className={closing ? 'gift-out' : 'gift-scrim'}
      cardClassName="gift-rise"
    >
      {worn && (
        <CatPerch align="center" borderless>
          <CatSprite id={worn} move={cheeringFor === gift.id ? 'giftCheer' : undefined} scale={REVEAL_SCALE} />
        </CatPerch>
      )}
      <div key={gift.id} className={skipped ? 'gift-skipped' : ''}>
        <div className="relative isolate mx-[-30px] mt-[-26px] overflow-hidden rounded-t border-b border-tint-line bg-tint px-[30px] pb-9 pt-[26px] max-md:-mx-5 max-md:px-5 max-md:pb-4 max-md:pt-5">
          <h2 id={headingId} className="text-headline">
            A gift for you
          </h2>
          <div className="relative mt-[18px] max-md:mt-3">
            <GiftRays />
            <GiftTile ref={glyphRef} amount={gift.amount} still={done} />
          </div>
        </div>
        {gift.message && (
          <p className="gift-in mx-auto mt-[18px] max-w-[380px] text-pretty wrap-break-word text-body text-ink-2 max-md:mt-3.5" style={{ animationDelay: `${GIFT_BEATS.message}ms` }}>
            “{gift.message}”
          </p>
        )}
        {!failed && (
          <div className={`mt-[18px] max-md:mt-3 ${done ? 'gift-in' : 'invisible'}`}>
            <button
              ref={hintRef}
              type="button"
              aria-disabled={claiming}
              onClick={claiming ? undefined : handleContinue}
              className="tap relative text-label text-ink-3 hover:text-ink-2"
            >
              {claiming ? 'Opening' : `${press} anywhere ${more ? 'for the next gift' : 'to continue'}`}
            </button>
          </div>
        )}
      </div>
      <LiveRegion ref={lineRef}>
        {failed ? (
          <Message
            title={GIFT_FAILED.title}
            className="mt-3.5 justify-center"
            action={
              <Button ref={retryRef} variant="secondary" size="sm" onClick={next}>
                Try again
              </Button>
            }
          >
            {GIFT_FAILED.body}
          </Message>
        ) : (
          slow && <p className="mt-3.5 text-pretty text-small text-ink-3">{SLOW_LINE}</p>
        )}
      </LiveRegion>
    </RevealShell>
  );
};

export const GiftReveal: React.FC = () => {
  const gift = useGiftReveal((state) => state.gift);
  const flight = useGiftReveal((state) => state.flight);

  return (
    <>
      {gift && <GiftCard gift={gift} />}
      {flight && <GiftFlight from={flight} />}
    </>
  );
};
