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
import { loadImage, useImageStatus } from '../../hooks/useImageStatus';
import { useOnboarding } from '../../hooks/useOnboarding';

import { isFocusLost } from '../../lib/focus';

import { STARTER_BOXES } from '../../constants/economy';

const STEP = 'flex flex-wrap items-center gap-2 max-md:flex-col';

function preloadBoxArt(): void {
  loadImage(MYSTERY_BOX_ART).catch(() => undefined);
}

preloadBoxArt();

export const Welcome: React.FC = () => {
  const meet = useOnboarding((state) => state.meet);
  const asking = useOnboarding((state) => state.asking);
  const { status, retry } = useImageStatus(MYSTERY_BOX_ART);
  const capsLock = useCapsLock();
  const { line, cancel } = useSignInLines();
  const [tries, setTries] = useState(0);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const wasAsking = useRef(asking);
  const retrying = tries > 0 && status === 'loading';
  const failed = status === 'failed' || retrying;

  useEffect(() => {
    const justAsked = asking && !wasAsking.current;
    wasAsking.current = asking;
    if ((justAsked || (tries > 0 && status === 'loaded')) && isFocusLost()) headingRef.current?.focus({ preventScroll: true });
  }, [asking, tries, status]);

  const handleRetry = (): void => {
    setTries((count) => count + 1);
    retry();
  };

  const boxes = <BoxRow key={tries} count={STARTER_BOXES} className={status === 'loaded' ? '' : 'invisible'} />;
  const step = (signIn: boolean): React.ReactNode => {
    const aside = signIn ? <>Or just start typing. <br className="max-md:hidden" />They'll wait.</> : "Or just start typing. They'll wait.";
    const standIn = (signIn && cancel) || (status === 'loading' && <LoadingLine>Getting your boxes ready</LoadingLine>) || (capsLock && <CapsLockNote />);
    return (
      <>
        {signIn ? (
          <div className="w-full md:w-auto md:min-w-60">
            <GoogleButton full bare />
          </div>
        ) : (
          <Button size="lg" className="w-full max-md:mb-0.5 md:w-auto" disabled={status !== 'loaded'} onClick={meet}>
            Unlock your first cat
          </Button>
        )}
        <div className="grid min-h-[30px] items-center max-md:justify-items-center md:ml-2 md:min-h-11">
          <div className={`col-start-1 row-start-1 ${standIn ? 'invisible' : ''}`}>{aside}</div>
          {standIn && <div className="col-start-1 row-start-1">{standIn}</div>}
        </div>
      </>
    );
  };

  const resting = (
    <ShelfMessage title="Three cats are waiting for you." headingRef={asking ? undefined : headingRef}>
      They promise to stay off your keyboard (they're lying).
    </ShelfMessage>
  );
  const restingStepRoom = asking && <div className={`invisible col-start-1 row-start-1 ${STEP}`}>{step(false)}</div>;
  const welcome = (
    <Shelf
      art={boxes}
      note={asking && line}
      actions={
        <div className="grid max-md:w-full">
          {restingStepRoom}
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
  return (
    <div className="grid grid-cols-[minmax(0,1fr)]">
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
              Typing works without them. Your three cats aren't going anywhere.
            </Message>
          </Shelf>
        </div>
      )}
    </div>
  );
};
