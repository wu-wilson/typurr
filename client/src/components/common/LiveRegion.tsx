import React from 'react';

interface LiveRegionProps {
  ref?: React.Ref<HTMLDivElement>;
  children: React.ReactNode;
  className?: string;
}

export const LiveRegion: React.FC<LiveRegionProps> = ({ ref, children, className = '' }) => (
  <div ref={ref} aria-live="polite" className={className}>
    {children}
  </div>
);
