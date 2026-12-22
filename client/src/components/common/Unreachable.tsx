import React, { useCallback, useEffect, useRef, useState } from 'react';

import { Button } from './Button';
import { CatSprite } from './CatSprite';
import { PageState } from './PageState';

import { usePerchScale } from '../../hooks/usePerchScale';
import { usePlayer } from '../../store/player';

import { isFocusLost } from '../../lib/focus';

/**
 * What the app opens on when the server can't say who's here, rather than a guest's page that looks like a lost account.
 * @returns The page, with no header since nothing in it would work, which tries again on a press or once back online
 */
export const Unreachable: React.FC = () => {
  const connect = usePlayer((state) => state.connect);
  const typeAsGuest = usePlayer((state) => state.typeAsGuest);
  const scale = usePerchScale();
  // Tries on their way, since coming back online starts one even while a press still waits on its own.
  const [tries, setTries] = useState(0);
  const trying = tries > 0;
  const headingRef = useRef<HTMLHeadingElement>(null);

  // It takes the loading line's place, so focus moves to the heading, which reads it out.
  useEffect(() => {
    if (isFocusLost()) headingRef.current?.focus();
  }, []);

  const tryAgain = useCallback((): void => {
    setTries((count) => count + 1);
    void connect().then(() => setTries((count) => count - 1));
  }, [connect]);

  useEffect(() => {
    window.addEventListener('online', tryAgain);
    return () => window.removeEventListener('online', tryAgain);
  }, [tryAgain]);

  return (
    <main className="mx-auto flex min-h-dvh w-col flex-col">
      <PageState
        art={<CatSprite id="miso" pose="nap" scale={scale} />}
        title="Couldn't reach Typurr"
        headingRef={headingRef}
        actions={
          <>
            {/* It rests through aria-disabled, so focus stays on it while it tries. */}
            <Button size="lg" aria-disabled={trying} onClick={trying ? undefined : tryAgain}>
              {trying ? 'Trying again' : 'Try again'}
            </Button>
            <button type="button" onClick={typeAsGuest} className="lnk tap relative self-center">
              Type as a guest
            </button>
          </>
        }
      >
        Nothing you&apos;ve saved is lost (everyone&apos;s still asleep).
      </PageState>
    </main>
  );
};
