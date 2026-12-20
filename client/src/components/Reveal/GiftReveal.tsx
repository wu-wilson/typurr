import React, { useEffect, useId, useRef, useState } from 'react';

import { GiftFlight } from './GiftFlight';
import { GiftRays } from './GiftRays';
import { GiftTile } from './GiftTile';
import { SLOW_LINE, SLOW_MS } from './Reveal';
import { RevealShell } from './RevealShell';
import { Button } from '../common/Button';
import { CatPerch } from '../common/CatPerch';
import { CatSprite } from '../common/CatSprite';
import { LiveRegion } from '../common/LiveRegion';
import { Message } from '../common/Message';
import { GIFT_FAILED } from '../Notices/copy';

import { useAfterDelay } from '../../hooks/useAfterDelay';
import { useGiftCard } from '../../hooks/useGiftCard';
import { useGiftReveal } from '../../hooks/useGiftReveal';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { usePlayer } from '../../store/player';

import { GIFT_BEATS } from '../../constants/animations';

/** The worn cat's scale on the card's edge, a box's reveal's own. */
const SCALE = 4;

/**
 * The gift's card, open from the line's Open: the worn cat on a stage, and an empty tile until the claim is in.
 * @returns The card. The worn cat sits on its edge over a band in the look's tint with the title, and cheers as each
 *   gift lands, its tile popping from rays that turn behind it, then its message and the hint below. A claim still out
 *   after two seconds says it's taking its time, and one that didn't go through says so with Try again, while a press
 *   anywhere else or Esc closes the card. Once a gift has landed, the hint, a button that takes focus, says what a press
 *   anywhere does: collect it, or open the next on the same card while more wait. A press or space during the beats
 *   skips them, and Esc collects once no claim is out
 */
const GiftCard: React.FC = () => {
  const dialogRef = useRef<HTMLDivElement>(null);
  const glyphRef = useRef<HTMLSpanElement>(null);
  const hintRef = useRef<HTMLButtonElement>(null);
  const retryRef = useRef<HTMLButtonElement>(null);
  const headingId = useId();
  const gift = useGiftReveal((state) => state.gift);
  const worn = usePlayer((state) => state.worn);
  // The hint names what the screen offers: a tap on touch, a click with a mouse.
  const press = useMediaQuery('(pointer: coarse)') ? 'Tap' : 'Click';
  const { done, skipped, skip, more, failed, claiming, closing, next, collect } = useGiftCard(gift, glyphRef);
  const slow = useAfterDelay(claiming, SLOW_MS);
  // The gift the cat last cheered for, so it cheers once as each lands and sits in between. A claim going out ends the
  // cheer for the gift on the card, so the cat sits while it's out and the next gift gets a cheer of its own.
  const [cheered, setCheered] = useState<number | null>(null);
  if (claiming && gift && cheered !== gift.id) setCheered(gift.id);

  // The hint takes focus as it comes, scrolled into a short window's view, and the next gift's beats give it to the
  // dialog, where space skips them.
  useEffect(() => {
    if (!done) {
      dialogRef.current?.focus({ preventScroll: true });
      return;
    }
    hintRef.current?.focus({ preventScroll: true });
    hintRef.current?.scrollIntoView({ block: 'nearest' });
  }, [done, gift?.id]);

  // A gift that didn't open puts focus on Try again, so Enter presses it, and a retry hands focus back to the dialog.
  useEffect(() => {
    if (failed) retryRef.current?.focus({ preventScroll: true });
    else if (!dialogRef.current?.contains(document.activeElement)) dialogRef.current?.focus({ preventScroll: true });
  }, [failed]);

  // The live line speaks once the card is whole, a render after the region is in place, so the next gift is said even
  // when it reads the same as the last.
  const [said, setSaid] = useState<number | null>(null);
  useEffect(() => {
    if (done && gift) setSaid(gift.id);
  }, [done, gift]);

  // A press skips the beats, then goes on once no claim is out, or closes a card whose claim didn't go through, as Esc
  // does, since a touch screen has no Esc.
  const handleContinue = more ? next : collect;
  let handlePress: (() => void) | undefined;
  if (gift && !done) handlePress = skip;
  else if (!claiming && !closing) handlePress = handleContinue;

  return (
    <RevealShell
      dialogRef={dialogRef}
      labelledBy={headingId}
      onPress={handlePress}
      tall
      onEscape={collect}
      announce={gift && said === gift.id ? `${gift.amount} kibble.${gift.message ? ` ${gift.message}` : ''}` : ''}
      className={closing ? 'gift-out' : 'gift-scrim'}
      cardClassName="gift-rise"
    >
      {/* The cat stays from gift to gift, sitting between its cheers, since a cat drawn anew in the same moment carries on
          the move it had rather than playing it again. */}
      {worn && (
        <CatPerch align="center" borderless>
          <CatSprite id={worn} move={gift && gift.id !== cheered ? 'giftCheer' : undefined} onMoved={() => setCheered(gift?.id ?? null)} scale={SCALE} />
        </CatPerch>
      )}
      {/* Each gift plays afresh from its tile's pop. */}
      <div key={gift?.id ?? 'waiting'} className={skipped ? 'gift-skipped' : ''}>
        {/* The stage runs to the card's edges, and the rays behind the tile stay inside it. */}
        <div className="relative isolate -mx-[30px] -mt-[26px] overflow-hidden rounded-t border-b border-tint-line bg-tint px-[30px] pb-9 pt-[26px] max-md:-mx-5 max-md:px-5 max-md:pb-4 max-md:pt-5">
          <h2 id={headingId} className="text-headline">
            A gift for you
          </h2>
          <div className="relative mt-[18px] max-md:mt-3">
            {gift ? (
              <>
                <GiftRays />
                <GiftTile ref={glyphRef} amount={gift.amount} still={done} />
              </>
            ) : (
              // The tile's place, empty while its claim is out, as a box waits on its cat.
              <span aria-hidden="true" className="mx-auto block h-[112px] w-[112px] rounded border border-tint-line md:h-[120px] md:w-[120px]" />
            )}
          </div>
        </div>
        {gift?.message && (
          <p className="gift-in mx-auto mt-[18px] max-w-[380px] text-pretty break-words text-body text-ink-2 max-md:mt-3.5" style={{ animationDelay: `${GIFT_BEATS.message}ms` }}>
            “{gift.message}”
          </p>
        )}
        {gift && (
          // No filled button: once the gift has landed, a press anywhere goes on, as the hint says.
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
      <LiveRegion>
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
  const flight = useGiftReveal((state) => state.flight);

  return (
    <>
      {open && <GiftCard />}
      {flight && <GiftFlight from={flight} />}
    </>
  );
};
