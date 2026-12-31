import React from 'react';

import { useAfterDelay } from '../../hooks/useAfterDelay';

import { ANNOUNCE_DELAY_MS } from '../../constants/config';

interface ChartLoadingProps {
  slow: boolean;
}

export const ChartLoading: React.FC<ChartLoadingProps> = ({ slow }) => {
  const readable = useAfterDelay(slow, ANNOUNCE_DELAY_MS);

  return (
    <div className="flex h-[120px] items-center justify-center md:h-[236px]">
      <p role="status" className="text-small text-ink-3">
        {readable ? 'Counting your tests' : ''}
      </p>
    </div>
  );
};
