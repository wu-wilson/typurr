import React, { useEffect } from 'react';

import { ResultStrip } from './ResultStrip';
import { GoogleButton, useSignInLines } from '../common/GoogleButton';
import { LiveRegion } from '../common/LiveRegion';

import { useIntoView } from '../../hooks/useIntoView';
import { useOnboarding } from '../../hooks/useOnboarding';
import { usePlayer } from '../../store/player';

interface SignInStripProps {
  opensBoxes?: boolean;
  icon?: React.ReactNode;
  children: React.ReactNode;
}

export const SignInStrip: React.FC<SignInStripProps> = ({ opensBoxes = false, icon, children }) => {
  const ask = useOnboarding((state) => state.ask);
  const { line, cancel } = useSignInLines();
  const cancelRef = useIntoView(line ? 'line' : Boolean(cancel));

  useEffect(() => {
    const askedBefore = useOnboarding.getState().asking;
    ask(opensBoxes);
    return () => ask(askedBefore && usePlayer.getState().auth !== 'signedIn');
  }, [ask, opensBoxes]);

  return (
    <ResultStrip>
      <div className="flex items-center gap-3">
        {icon}
        <div className="grid">
          <p className={`col-start-1 row-start-1 text-pretty ${line ? 'invisible' : ''}`}>{children}</p>
          <LiveRegion className="col-start-1 row-start-1 self-center">{line}</LiveRegion>
        </div>
      </div>
      <div className="flex flex-col items-start gap-3 md:ml-auto md:flex-none md:flex-row-reverse md:items-center md:gap-4">
        <GoogleButton className="w-full md:w-60" />
        {cancel && (
          <div ref={cancelRef} className="flex">
            {cancel}
          </div>
        )}
      </div>
    </ResultStrip>
  );
};
