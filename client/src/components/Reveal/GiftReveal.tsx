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
import { useTouch } from '../../hooks/useTouch';
import { usePlayer } from '../../store/player';

import { GIFT_BEATS } from '../../constants/animations';

import type { Gift } from '../../types/api';

interface GiftCardProps {
  /** The gift on the card, playing from the moment it comes on while its claim goes out. */
  gift: Gift;
}

/**
 * The gift's card, open from the line's Open, which plays each gift at once while its claim goes out.
 * @param props - The gift on the card
 * @returns The card: the worn cat cheering on its edge, the tint's band with the title, the rays and the tile, then the
 *   message, and the hint once the gift is whole, reading Opening until its claim is in, or Try again for a claim that
 *   didn't go through
 */
const GiftCard: React.FC<GiftCardProps> = ({ gift }) => {
  const dialogRef = useRef<HTMLDivElement>(null);
  const glyphRef = useRef<HTMLSpanElement>(null);
  const hintRef = useRef<HTMLButtonElement>(null);
  const retryRef = useRef<HTMLButtonElement>(null);
  const lineRef = useRef<HTMLDivElement>(null);
  const headingId = useId();
  const worn = usePlayer((state) => state.worn);
  // The hint names what the screen offers: a tap on touch, a click with a mouse.
  const press = useTouch() ? 'Tap' : 'Click';
  const { done, skipped, skip, more, failed, claiming, closing, next, collect } = useGiftCard(gift, glyphRef);
  const slow = useAfterDelay(claiming, SLOW_MS);
  // The gift the cat cheers for, from a task after it comes on, once a cheer still under way for the gift before has let
  // go of the cat (`MovingCat`), so each gift gets a cheer of its own. The cat sits in between.
  const [cheering, setCheering] = useState<number | null>(null);
  useEffect(() => {
    const timer = window.setTimeout(() => setCheering(gift.id));
    return () => window.clearTimeout(timer);
  }, [gift.id]);

  // Each gift plays from the card's top, where a short window scrolled down to the last one's hint.
  useLayoutEffect(() => {
    dialogRef.current?.scrollTo(0, 0);
  }, [gift.id]);

  // A gift that didn't open puts focus on Try again, so Enter presses it. Otherwise the hint takes focus as it comes, as
  // after a retry, and again as the claim lands, since a press while it read Opening gave focus to the dialog. It's
  // scrolled into a short window's view. Each gift's beats give focus to the dialog, where space skips them.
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

  // A slow claim's line, or one that didn't go through with its Try again, sits at the card's foot, past the end of a
  // short window, so it comes into view.
  useEffect(() => {
    if (slow || failed) lineRef.current?.scrollIntoView({ block: 'nearest' });
  }, [slow, failed]);

  // The live line speaks once the card is whole and its claim is in, so a gift that didn't open is never said as one
  // that came, and a render after the region is in place, so the next gift is said even when it reads the same as the
  // last.
  const [said, setSaid] = useState<number | null>(null);
  useEffect(() => {
    if (done && !claiming && !failed) setSaid(gift.id);
  }, [done, claiming, failed, gift.id]);

  // A press skips the beats, then goes on once the claim is in. On a card whose claim didn't go through it closes at
  // once, as Esc does, since a touch screen has no Esc.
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
      announce={said === gift.id ? `${gift.amount} kibble.${gift.message ? ` ${gift.message}` : ''}` : ''}
      className={closing ? 'gift-out' : 'gift-scrim'}
      cardClassName="gift-rise"
    >
      {/* The cat stays from gift to gift, sitting between its cheers, since a cat drawn anew in the same moment carries on
          the move it had rather than playing it again. */}
      {worn && (
        <CatPerch align="center" borderless>
          <CatSprite id={worn} move={cheering === gift.id ? 'giftCheer' : undefined} onMoved={() => setCheering(null)} scale={REVEAL_SCALE} />
        </CatPerch>
      )}
      {/* Each gift plays afresh from its tile's pop. */}
      <div key={gift.id} className={skipped ? 'gift-skipped' : ''}>
        {/* The stage runs to the card's edges, and the rays behind the tile stay inside it. */}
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
          // No filled button: once the gift is whole and claimed, a press anywhere goes on, as the hint says.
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
      {/* Stays mounted, so a slow claim or one that didn't go through is announced as it appears. */}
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
          slow && <p className="mt-3.5 text-small text-ink-3">{SLOW_LINE}</p>
        )}
      </LiveRegion>
    </RevealShell>
  );
};

/**
 * The gift reveal, the other modal beside a box's: a gift's card while it's open, then its kibble's flight to the header.
 * @returns The card while it's open, and the glyph while it flies, or nothing
 */
export const GiftReveal: React.FC = () => {
  const open = useGiftReveal((state) => state.open);
  const gift = useGiftReveal((state) => state.gift);
  const flight = useGiftReveal((state) => state.flight);

  return (
    <>
      {open && gift && <GiftCard gift={gift} />}
      {flight && <GiftFlight from={flight} />}
    </>
  );
};
