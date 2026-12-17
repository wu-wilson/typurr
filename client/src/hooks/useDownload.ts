import { useState } from 'react';

import { usePlayer } from '../store/player';

/** Where Download my data stands: ready, getting the file ready, not saved, or saved under its name. */
type DownloadState = { status: 'idle' | 'working' | 'failed' } | { status: 'done'; name: string };

/** Result of {@link useDownload}. */
interface UseDownloadResult {
  state: DownloadState;
  start: () => void;
}

/**
 * Download my data: the account as one file to keep, from the server.
 * @returns Its state, working, then the name the file saved under or that it didn't work, and the press handler
 */
export function useDownload(): UseDownloadResult {
  const download = usePlayer((state) => state.download);
  const [state, setState] = useState<DownloadState>({ status: 'idle' });

  const start = (): void => {
    setState({ status: 'working' });
    download()
      .then((outcome) => {
        if (outcome.ok) setState({ status: 'done', name: outcome.name });
        // A stale answer, for an account no longer on screen, saved nothing and goes back to ready.
        else setState({ status: outcome.reason === 'stale' ? 'idle' : 'failed' });
      })
      .catch(() => setState({ status: 'failed' }));
  };

  return { state, start };
}
