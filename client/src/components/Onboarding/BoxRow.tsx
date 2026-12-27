import React from 'react';

import { MysteryBox } from '../common/MysteryBox';

const SCALE = 2;

interface BoxRowProps {
  count: number;
  className?: string;
}

export const BoxRow: React.FC<BoxRowProps> = ({ count, className = '' }) => (
  <div className={`flex flex-none items-end ${className}`} style={{ gap: 3 * SCALE }}>
    {Array.from({ length: count }, (_, index) => (
      <MysteryBox key={index} scale={SCALE} />
    ))}
  </div>
);
