import React from 'react';

import { Button } from '../common/Button';
import { LiveRegion } from '../common/LiveRegion';
import { Message } from '../common/Message';
import { SettingRow } from '../Settings/SettingRow';

import { useDownload } from '../../hooks/useDownload';
import { useIntoView } from '../../hooks/useIntoView';

/**
 * Download my data's row, in Settings and on the Account page.
 * @returns The row, saying Getting it ready while it works, then a line naming the file, where it went and what's in
 *   it, or that it didn't work and nothing was lost
 */
export const DownloadRow: React.FC = () => {
  const { state, start } = useDownload();
  const working = state.status === 'working';
  const lineRef = useIntoView(state.status === 'done' || state.status === 'failed');

  return (
    <>
      <SettingRow title="Download my data" help="Your cats, tests and kibble, as one file to keep.">
        {/* It rests through aria-disabled, so focus stays on it while it works and is there to press again. */}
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
        {state.status === 'failed' && (
          <Message title="Download didn't work." className="pb-2.5 pt-1.5">
            Your data is safe. Try again in a moment.
          </Message>
        )}
      </LiveRegion>
    </>
  );
};
