import React from 'react';

import { Button } from '../common/Button';
import { LiveRegion } from '../common/LiveRegion';
import { Message } from '../common/Message';
import { SettingRow } from '../Settings/SettingRow';

import { useDownload } from '../../hooks/useDownload';
import { useIntoView } from '../../hooks/useIntoView';

export const DownloadRow: React.FC = () => {
  const { state, start } = useDownload();
  const working = state.status === 'working';
  const lineRef = useIntoView(state.status !== 'idle' && !working);

  return (
    <>
      <SettingRow title="Download my data" help="Your cats, tests and kibble, as one file to keep.">
        <Button size="sm" variant="secondary" aria-disabled={working} onClick={working ? undefined : start}>
          {working ? 'Getting it ready' : 'Download'}
        </Button>
      </SettingRow>
      <LiveRegion ref={lineRef}>
        {state.status === 'done' && (
          <Message tone="news" title={`${state.name} is in your downloads.`} className="pb-2.5 pt-1.5">
            It holds everything in your account, a copy to keep.
          </Message>
        )}
        {state.status === 'limited' && (
          <Message title="Too many downloads." className="pb-2.5 pt-1.5">
            Your data is safe. Try again in an hour.
          </Message>
        )}
        {state.status === 'failed' && (
          <Message title="Download didn't work." className="pb-2.5 pt-1.5">
            Your data is safe. Try again in a moment.
          </Message>
        )}
      </LiveRegion>
    </>
  );
};
