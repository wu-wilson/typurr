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
  const [tries, setTries] = useState(0);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const wasAsking = useRef(asking);
  // A retry keeps the line and its button, quiet while it waits, so focus stays on it.
  const retrying = tries > 0 && status === 'loading';
  const failed = status === 'failed' || retrying;

  // Once the boxes are in, the line goes with its button, and once a guest is asked to sign in, Unlock your first cat
  // goes, so focus lands on the heading rather than nowhere. A welcome that comes up asking already, as after a guest's
  // results, took no button away.
  useEffect(() => {
    const asked = asking && !wasAsking.current;
    wasAsking.current = asking;
    if ((asked || (tries > 0 && status === 'loaded')) && isFocusLost()) headingRef.current?.focus({ preventScroll: true });
  }, [asking, tries, status]);

  const handleRetry = (): void => {
    setTries((count) => count + 1);
    retry();
  };

  // While the art loads the boxes hold their place unseen and the button waits. Each try draws them afresh, since a
  // picture that failed stays broken.
  const boxes = <BoxRow key={tries} count={STARTER_BOXES} className={status === 'loaded' ? '' : 'invisible'} />;
  // Caps lock's note stands in the aside's place, which the aside keeps unseen in a slot as tall as the note, and from
  // desktop up as tall as Continue with Google, so neither moves the words. While the boxes load, their loading line
  // keeps the slot.
  const caps = capsLock && status !== 'loading';
  // The step: Unlock your first cat, or Continue with Google once a guest is asked to sign in, and the aside. Beside
  // the wider Continue with Google the aside takes two lines from desktop up, so the step is no wider than the resting
  // one. On a phone, where the step stacks, Unlock your first cat holds the 44px Continue with Google takes, so it's no
  // taller either.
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
          <Button size="lg" className="w-full max-md:mb-0.5 md:w-auto" disabled={status !== 'loaded'} onClick={meet}>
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

  const resting = (
    <ShelfMessage title="Three cats are waiting for you." headingRef={asking ? undefined : headingRef}>
      They promise to stay off your keyboard (they&apos;re lying).
    </ShelfMessage>
  );
  // Once a guest is asked to sign in, the sign in's message and Google's step stand over the resting ones, which keep
  // their room unseen, so both steps wrap at the same widths and the words stay put, on a phone too. The sign in's line
  // takes the message's place, as the shelf's notes do.
  const welcome = (
    <Shelf
      art={boxes}
      note={asking && line}
      actions={
        <div className="grid max-md:w-full">
          {asking && <div className={`invisible col-start-1 row-start-1 ${STEP}`}>{step(false)}</div>}
          <div className={`col-start-1 row-start-1 ${STEP}`}>{step(asking)}</div>
        </div>
      }
    >
      {asking ? (
        <div className="grid">
          <div className="invisible col-start-1 row-start-1">{resting}</div>
          <div className="col-start-1 row-start-1 self-end">
            <ShelfMessage title="Your cats live in your account." headingRef={headingRef}>
              Sign in and the boxes open.
            </ShelfMessage>
          </div>
        </div>
      ) : (
        resting
      )}
    </Shelf>
  );
  // When the boxes didn't load, the line and Try again stand over the welcome, which keeps its room unseen, so the words
  // stay put as the boxes come in. Caps lock's note stands in the line's place, and Try again keeps its own. From
  // desktop up the line is as tall as Try again, so one line centers on it.
  return (
    <div className="grid">
      <div className={`col-start-1 row-start-1 ${failed ? 'invisible' : ''}`}>{welcome}</div>
      {failed && (
        <div className="col-start-1 row-start-1 self-end">
          <Shelf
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
        </div>
      )}
    </div>
  );
};
