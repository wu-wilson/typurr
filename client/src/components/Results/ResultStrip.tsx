import React from 'react';

interface ResultStripProps {
  children: React.ReactNode;
}

export const ResultStrip: React.FC<ResultStripProps> = ({ children }) => (
  <div className="mt-4 flex flex-col gap-3 rounded bg-wash p-4 text-ui text-ink-2 md:min-h-[clamp(46px,100vh-640px,52px)] md:flex-row md:items-center md:py-2.5 md:pl-4 md:pr-2.5">{children}</div>
);
