import React, { useEffect } from 'react';

import { GoogleButton, useSignInLines } from '../common/GoogleButton';
import { KibbleIcon } from '../common/Kibble';
import { LiveRegion } from '../common/LiveRegion';

import { useIntoView } from '../../hooks/useIntoView';
import { useOnboarding } from '../../hooks/useOnboarding';
import { usePlayer } from '../../store/player';

/**
 * A guest's note under the results card: one line, and Continue with Google, after which the boxes open.
 * @returns The note, which from desktop up keeps its height through every sign in state, so the results never outgrow
 *   the window
 */
export const GuestNote: React.FC = () => {
  const ask = useOnboarding((state) => state.ask);
  const { line, cancel } = useSignInLines();
  // On a phone Cancel comes up under the button, where a short window may end, and sign in's line can run longer than the
  // note's and push it further down.
  const cancelRef = useIntoView(line ? 'line' : Boolean(cancel));

  // It asks for a sign in while it shows. Leaving it puts back whether the welcome had already asked, unless the guest
  // has signed in since.
  useEffect(() => {
    const asked = useOnboarding.getState().asking;
    ask(true);
    return () => ask(asked && usePlayer.getState().auth !== 'signedIn');
  }, [ask]);

  // Sign in's own line takes the note's place, which keeps its room unseen, and Cancel stands beside the button from
  // desktop up, so neither moves the button or makes the note taller.
  return (
    <div className="mt-4 flex flex-col gap-3 rounded bg-wash p-4 text-ui text-ink-2 md:flex-row md:items-center md:py-2.5 md:pl-4 md:pr-2.5">
      <div className="flex items-center gap-3">
        <KibbleIcon />
        <div className="grid">
          <p className={`col-start-1 row-start-1 text-pretty ${line ? 'invisible' : ''}`}>
            <b className="font-medium text-ink">Your cats live in your account.</b> Sign in and the boxes open.
          </p>
          <LiveRegion className="col-start-1 row-start-1 self-center">{line}</LiveRegion>
        </div>
      </div>
      <div className="flex flex-col items-start gap-3 md:ml-auto md:flex-none md:flex-row-reverse md:items-center md:gap-4">
        <div className="w-full md:w-60">
          <GoogleButton full bare />
        </div>
        {cancel && (
          <div ref={cancelRef} className="flex">
            {cancel}
          </div>
        )}
      </div>
    </div>
  );
};
