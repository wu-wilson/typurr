import React from 'react';

import { useSlowLoad } from '../../hooks/useSlowLoad';

interface LoadingLineProps {
  children: string;
  className?: string;
}

export const LoadingLine: React.FC<LoadingLineProps> = ({ children, className = '' }) => {
  const slow = useSlowLoad(true);

  return (
    <p role="status" className={`text-small text-ink-3 ${className}`}>
      {slow ? children : ''}
    </p>
  );
};
