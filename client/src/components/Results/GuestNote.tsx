import React, { useEffect } from 'react';

import { GoogleButton } from '../common/GoogleButton';
import { KibbleIcon } from '../common/Kibble';

import { useOnboarding } from '../../hooks/useOnboarding';
import { usePlayer } from '../../store/player';

/**
 * A guest's note under the results card: one line, and Google's button, after which the boxes open.
 * @returns The note
 */
export const GuestNote: React.FC = () => {
  const ask = useOnboarding((state) => state.ask);

  // It asks for a sign in while it shows. Leaving it puts back whether the welcome had already asked, unless the guest
  // has signed in since.
  useEffect(() => {
    const asked = useOnboarding.getState().asking;
    ask(true);
    return () => ask(asked && usePlayer.getState().auth !== 'signedIn');
  }, [ask]);

  return (
    <div className="mt-4 flex flex-col gap-3 rounded bg-wash p-4 text-ui text-ink-2 md:flex-row md:items-center md:py-2.5 md:pl-4 md:pr-2.5">
      <div className="flex items-center gap-3">
        <KibbleIcon />
        <p>
          <b className="font-medium text-ink">Your cats live in your account.</b> Sign in and the boxes open.
        </p>
      </div>
      <div className="w-full flex-none md:ml-auto md:w-60">
        <GoogleButton full />
      </div>
    </div>
  );
};
