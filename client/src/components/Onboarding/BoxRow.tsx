import React from 'react';

import { MysteryBox } from '../common/MysteryBox';

/** Whole screen pixels per art pixel, at every width. */
const SCALE = 2;

interface BoxRowProps {
  /** How many boxes stand in the row. */
  count: number;
  className?: string;
}

/**
 * Mystery boxes in a row at 2x, 3 art pixels apart and bottom aligned, so they stand on a surface as cats do.
 * @param props - How many, and classes
 * @returns The row
 */
export const BoxRow: React.FC<BoxRowProps> = ({ count, className = '' }) => (
  <div className={`flex flex-none items-end ${className}`} style={{ gap: 3 * SCALE }}>
    {Array.from({ length: count }, (_, index) => (
      <MysteryBox key={index} scale={SCALE} label="A locked cat, peeking out of a box" />
    ))}
  </div>
);
