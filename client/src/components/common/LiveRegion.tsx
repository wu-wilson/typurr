import React from 'react';

interface LiveRegionProps {
  children?: React.ReactNode;
  className?: string;
}

/**
 * A polite live region that stays mounted where in-place lines appear, so each is announced as it arrives.
 * @param props - The lines showing now, if any, and classes for where it sits
 * @returns The live region
 */
export const LiveRegion: React.FC<LiveRegionProps> = ({ children, className = '' }) => (
  <div aria-live="polite" className={className}>
    {children}
  </div>
);
