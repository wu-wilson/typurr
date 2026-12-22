import React from 'react';

import { LiveRegion } from '../common/LiveRegion';
import { Message } from '../common/Message';

interface RetryLineProps {
  /** What didn't load, or null while nothing failed. */
  title: string | null;
  /** What still works. */
  children: React.ReactNode;
  onRetry: () => void;
}

/**
 * A line on a cat's page about something that didn't load, with Try again.
 * @param props - What didn't load, what still works, and what Try again does
 * @returns The line, in a live region that stays mounted, so it's announced as it appears
 */
export const RetryLine: React.FC<RetryLineProps> = ({ title, children, onRetry }) => (
  // While it's empty, the region takes back the gap the page puts before it.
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
