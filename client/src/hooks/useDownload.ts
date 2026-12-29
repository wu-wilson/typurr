import { useState } from 'react';

import { usePlayer } from '../store/player';

type DownloadState = { status: 'idle' | 'working' | 'limited' | 'failed' } | { status: 'done'; name: string };

interface UseDownloadResult {
  state: DownloadState;
  start: () => void;
}

export function useDownload(): UseDownloadResult {
  const download = usePlayer((state) => state.download);
  const [state, setState] = useState<DownloadState>({ status: 'idle' });

  const start = (): void => {
    setState({ status: 'working' });
    void download().then((outcome) => {
      if (outcome.ok) setState({ status: 'done', name: outcome.name });
      else setState({ status: outcome.reason === 'stale' ? 'idle' : outcome.reason });
    });
  };

  return { state, start };
}
