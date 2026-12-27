import React from 'react';

import { SEEDS } from '../../constants/themes';

interface SwatchesProps {
  cat: string;
}

export const Swatches: React.FC<SwatchesProps> = ({ cat }) => (
  <span className="flex flex-none gap-1 forced-color-adjust-none" aria-hidden="true">
    {SEEDS[cat]?.map((color, index) => (
      <i key={index} className="block h-[18px] w-[18px] rounded-xs shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--ink)_7%,transparent)]" style={{ background: color }} />
    ))}
  </span>
);
