import React, { useEffect, useRef, useState } from 'react';

import { BoxRow } from './BoxRow';
import { Button } from '../common/Button';
import { GoogleButton, useSignInLines } from '../common/GoogleButton';
import { LoadingLine } from '../common/LoadingLine';
import { Message } from '../common/Message';
import { MYSTERY_BOX_ART } from '../common/MysteryBox';
import { CapsLockNote } from '../Test/CapsLockNote';
import { Shelf, ShelfMessage } from '../Test/Shelf';

import { useCapsLock } from '../../hooks/useCapsLock';
import { useImageStatus } from '../../hooks/useImageStatus';
import { useOnboarding } from '../../hooks/useOnboarding';

import { isFocusLost } from '../../lib/focus';

import { STARTER_BOXES } from '../../constants/economy';

/** The step's row: a button and its aside, side by side from desktop up and stacked on a phone. */
const STEP = 'flex flex-wrap items-center gap-2 max-md:flex-col';

/**
 * A first visit on the words card's shelf: three boxes and Unlock your first cat, which asks a guest to sign in.
 * @returns The welcome on the shelf
 */
export const Welcome: React.FC = () => {
  const meet = useOnboarding((state) => state.meet);
  const asking = useOnboarding((state) => state.asking);
  const { status, retry } = useImageStatus(MYSTERY_BOX_ART);
  const capsLock = useCapsLock();
  const { line, cancel } = useSignInLines();
  const [retried, setRetried] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  // A retry keeps the line and its button, quiet while it waits, so focus stays on it.
  const retrying = retried && status === 'loading';
  const failed = status === 'failed' || retrying;

  // Once the boxes are in, the line goes with its button, and once a guest is asked to sign in, Unlock your first cat
  // goes, so focus lands on the heading rather than nowhere.
  useEffect(() => {
    if ((asking || (retried && status === 'loaded')) && isFocusLost()) headingRef.current?.focus({ preventScroll: true });
  }, [asking, retried, status]);

  const handleRetry = (): void => {
    setRetried(true);
    retry();
  };

  // Caps lock's note stands in the line's place, and Try again keeps its own. From desktop up the line is as tall as
  // Try again, so one line centers on it. Its key keeps React from reusing Try again as Unlock your first cat, so
  // focus goes to the heading as the boxes come in.
  if (failed) {
    return (
      <Shelf
        key="failed"
        note={capsLock && <CapsLockNote />}
        actions={
          <Button variant="secondary" size="sm" aria-disabled={retrying} onClick={retrying ? undefined : handleRetry}>
            {retrying ? 'Trying again' : 'Try again'}
          </Button>
        }
      >
        <Message title="The boxes didn't load." className="md:min-h-[30px]">
          Typing works while we try again. Your three cats aren&apos;t going anywhere.
        </Message>
      </Shelf>
    );
  }
  // While the art loads the boxes hold their place unseen and the button waits.
  const boxes = <BoxRow count={STARTER_BOXES} className={status === 'loaded' ? '' : 'invisible'} />;
  // Caps lock's note stands in the aside's place, which the aside keeps unseen in a slot as tall as the note, and from
  // desktop up as tall as Google's button, so neither moves the words. While the boxes load, their loading line keeps
  // the slot.
  const caps = capsLock && status !== 'loading';
  // The step: Unlock your first cat, or Google's button once a guest is asked to sign in, and the aside. Beside
  // Google's wider button the aside takes two lines from desktop up, so the step is no wider than the resting one.
  const step = (signIn: boolean): React.ReactNode => {
    let aside: React.ReactNode = "Or just start typing. They'll wait.";
    if (signIn) aside = <>Or just start typing. <br className="max-md:hidden" />They&apos;ll wait.</>;
    if (status === 'loading') aside = <LoadingLine>Getting your boxes ready</LoadingLine>;
    // While Google's window is open Cancel takes the slot, ahead of caps lock's note, which is back once the wait ends.
    const over = (signIn && cancel) || (caps && <CapsLockNote />);
    return (
      <>
        {signIn ? (
          <div className="w-full md:w-60">
            <GoogleButton full bare />
          </div>
        ) : (
          <Button size="lg" className="w-full md:w-auto" disabled={status !== 'loaded'} onClick={meet}>
            Unlock your first cat
          </Button>
        )}
        <div className="grid min-h-[30px] items-center max-md:justify-items-center md:ml-2 md:min-h-11">
          <div className={`col-start-1 row-start-1 ${over ? 'invisible' : ''}`}>{aside}</div>
          {over && <div className="col-start-1 row-start-1">{over}</div>}
        </div>
      </>
    );
  };

  // Once a guest is asked to sign in, Google's step stands over the resting one, which keeps its room unseen from
  // desktop up, so both wrap at the same widths and the words stay put. The sign in's line takes the message's place,
  // as the shelf's notes do.
  return (
    <Shelf
      art={boxes}
      note={asking && line}
      actions={
        <div className="grid max-md:w-full">
          {asking && (
            <div className={`invisible col-start-1 row-start-1 max-md:hidden ${STEP}`}>
              {step(false)}
            </div>
          )}
          <div className={`col-start-1 row-start-1 ${STEP}`}>{step(asking)}</div>
        </div>
      }
    >
      {asking ? (
        <ShelfMessage title="Your cats live in your account." headingRef={headingRef}>
          Sign in and the boxes open.
        </ShelfMessage>
      ) : (
        <ShelfMessage title="Three cats are waiting for you." headingRef={headingRef}>
          They promise to stay off your keyboard (they&apos;re lying).
        </ShelfMessage>
      )}
    </Shelf>
  );
};
