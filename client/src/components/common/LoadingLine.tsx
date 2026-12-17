import React from 'react';

import { useSlowLoad } from '../../hooks/useSlowLoad';

interface LoadingLineProps {
  /** The line, like Waking everyone up. */
  children: string;
  className?: string;
}

/**
 * A quiet loading line, mounted while a load is in flight, that only shows once it has taken `LOADING_DELAY_MS`.
 * @param props - The line and classes
 * @returns A status region, empty until the delay so a fast load never flashes the line, then announcing it
 */
export const LoadingLine: React.FC<LoadingLineProps> = ({ children, className = '' }) => {
  const slow = useSlowLoad(true);

  return (
    <p role="status" className={`text-small text-ink-3 ${className}`}>
      {slow ? children : ''}
    </p>
  );
};
