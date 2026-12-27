import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router';

import { Button } from './Button';
import { CatSprite } from './CatSprite';
import { PageState } from './PageState';

import { usePerchScale } from '../../hooks/usePerchScale';
import { usePlayer } from '../../store/player';

export const Unreachable: React.FC = () => {
  const connect = usePlayer((state) => state.connect);
  const typeAsGuest = usePlayer((state) => state.typeAsGuest);
  const navigate = useNavigate();
  const scale = usePerchScale();
  const [pendingTries, setPendingTries] = useState(0);
  const trying = pendingTries > 0;

  const tryAgain = useCallback((): void => {
    setPendingTries((count) => count + 1);
    void connect().then(() => setPendingTries((count) => count - 1));
  }, [connect]);

  useEffect(() => {
    window.addEventListener('online', tryAgain);
    return () => window.removeEventListener('online', tryAgain);
  }, [tryAgain]);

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
