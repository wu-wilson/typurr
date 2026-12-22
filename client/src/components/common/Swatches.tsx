import React from 'react';

import { SEEDS } from '../../constants/themes';

interface SwatchesProps {
  /** The cat whose look they show. */
  cat: string;
}

/**
 * A look's six seed colors as 18px squares with 4px corners, each with a faint edge so a light one shows on white.
 * @param props - The cat whose look they show
 * @returns The swatches, decorative since the line beside them says whose look it is
 */
export const Swatches: React.FC<SwatchesProps> = ({ cat }) => (
  // The colors are what it shows, so forced colors leave them be.
  <span className="flex flex-none gap-1 forced-color-adjust-none" aria-hidden="true">
    {SEEDS[cat]?.map((color, index) => (
      <i key={index} className="block h-[18px] w-[18px] rounded-xs shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--ink)_7%,transparent)]" style={{ background: color }} />
    ))}
  </span>
);
