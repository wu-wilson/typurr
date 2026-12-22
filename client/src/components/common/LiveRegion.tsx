import React from 'react';

interface LiveRegionProps {
  /** The region, to measure it or to scroll to a line that lands past the window's end. */
  ref?: React.Ref<HTMLDivElement>;
  children?: React.ReactNode;
  className?: string;
}

/**
 * A polite live region that stays mounted where in-place lines appear, so each is announced as it arrives.
 * @param props - The region's ref, the lines showing now, if any, and classes for where it sits
 * @returns The live region
 */
export const LiveRegion: React.FC<LiveRegionProps> = ({ ref, children, className = '' }) => (
  <div ref={ref} aria-live="polite" className={className}>
    {children}
  </div>
);
