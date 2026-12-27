import React from 'react';

import { useBreakpoint } from '../../hooks/useBreakpoint';

import { CAST } from '../../constants/cats';
import { SEATS } from '../../constants/economy';

function outPart(out: number | null): string {
  if (out === null) return '';
  return out ? `, ${out} of ${SEATS} out` : ', nobody out';
}

interface CafeHeaderProps {
  met: number;
  out: number | null;
  children?: React.ReactNode;
}

export const CafeHeader: React.FC<CafeHeaderProps> = ({ met, out, children }) => {
  if (useBreakpoint() === 'phone') return null;
  return (
    <div className="mt-7 flex min-h-[30px] items-baseline gap-3">
      <h1 className="text-title">Cafe</h1>
      <span className="text-ui text-ink-3">
        {met} of {CAST.length} cats{outPart(out)}
      </span>
      {children && <span className="ml-auto self-center">{children}</span>}
    </div>
  );
};
