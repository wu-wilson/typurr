import React from 'react';

import { LiveRegion } from '../common/LiveRegion';
import { Message } from '../common/Message';

interface RetryLineProps {
  title: string | null;
  children: React.ReactNode;
  onRetry: () => void;
}

export const RetryLine: React.FC<RetryLineProps> = ({ title, children, onRetry }) => (
  <LiveRegion className="empty:-mt-3.5">
    {title && (
      <Message title={title}>
        {children}{' '}
        <button type="button" className="lnk tap relative" onClick={onRetry}>
          Try again
        </button>
      </Message>
    )}
  </LiveRegion>
);
