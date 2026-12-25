import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router';

import { Button } from './Button';
import { CatSprite } from './CatSprite';
import { PageState } from './PageState';

import { usePerchScale } from '../../hooks/usePerchScale';
import { usePlayer } from '../../store/player';

/**
 * What the app opens on when the server can't say who's here, rather than a guest's page that looks like a lost account.
 * @returns The page, with no header since nothing in it would work, which tries again on a press or once back online
 */
export const Unreachable: React.FC = () => {
  const connect = usePlayer((state) => state.connect);
  const typeAsGuest = usePlayer((state) => state.typeAsGuest);
  const navigate = useNavigate();
  const scale = usePerchScale();
  // Tries on their way, since coming back online starts one even while a press still waits on its own.
  const [tries, setTries] = useState(0);
  const trying = tries > 0;

  const tryAgain = useCallback((): void => {
    setTries((count) => count + 1);
    void connect().then(() => setTries((count) => count - 1));
  }, [connect]);

  useEffect(() => {
    window.addEventListener('online', tryAgain);
    return () => window.removeEventListener('online', tryAgain);
  }, [tryAgain]);

  // On to the test, since most other pages would only ask a guest to sign in, which needs the server too.
  const handleGuest = (): void => {
    typeAsGuest();
    navigate('/', { replace: true });
  };

  return (
    <main className="mx-auto flex min-h-dvh w-col flex-col">
      <PageState
        art={<CatSprite id="miso" pose="nap" scale={scale} />}
        title="Couldn't reach Typurr"
        swapsIn
        actions={
          <>
            {/* It rests through aria-disabled, so focus stays on it while it tries. */}
            <Button size="lg" aria-disabled={trying} onClick={trying ? undefined : tryAgain}>
              {trying ? 'Trying again' : 'Try again'}
            </Button>
            <button type="button" onClick={handleGuest} className="lnk tap relative self-center">
              Type as a guest
            </button>
          </>
        }
      >
        Nothing you've saved is lost (everyone's still asleep).
      </PageState>
    </main>
  );
};
