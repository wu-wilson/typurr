import React from 'react';

import { useBreakpoint } from '../../hooks/useBreakpoint';

import { CAST } from '../../constants/cats';
import { SEATS } from '../../constants/economy';

/**
 * Who's out, after the cats met.
 * @param out - Cats out, or null before the first cat
 * @returns The words that follow the cats met, or nothing before the first cat
 */
function outPart(out: number | null): string {
  if (out === null) return '';
  return out ? `, ${out} of ${SEATS} out` : ', nobody out';
}

interface CafeHeaderProps {
  /** Cats met. */
  met: number;
  /** Cats out, or ticked while choosing who's out, or null before the first cat to name only the cats met. */
  out: number | null;
  /** At the row's right end, like Choose who's out. */
  children?: React.ReactNode;
}

/**
 * Desktop's title row for the cafe: the title, the counts (7 of 28 cats, 3 of 8 out) and what sits at the right end.
 * @param props - The cats met and out, and the right end
 * @returns The title row, or nothing on a phone, whose top bar holds the title
 */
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
