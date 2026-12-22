import React, { useRef } from 'react';

import { chartGeometry, trend } from './chart';
import { ChartPlot } from '../Results/SpeedChart';

import { useBreakpoint } from '../../hooks/useBreakpoint';
import { useElementWidth } from '../../hooks/useElementWidth';

import type { ChartPoint } from '../Results/chart';

/** The chart's height in px, and the most tests it numbers along the bottom after the first, on a phone and from desktop up. */
const SIZE = { phone: { height: 120, numbers: 3 }, desktop: { height: 236, numbers: 6 } };

interface SpeedChartProps {
  /** The points, oldest first, one a test. */
  points: ChartPoint[];
  /** What it shows, for its spoken name, like over the last 50 tests. */
  span: string;
}

/**
 * Speed over time: wpm as the accent line over raw, on four round gridlines fitted to them so a small gain still reads.
 * @param props - The points and what they span
 * @returns The chart, with the speeds at the left and the tests numbered along the bottom
 */
export const SpeedChart: React.FC<SpeedChartProps> = ({ points, span }) => {
  const boxRef = useRef<HTMLDivElement>(null);
  const width = useElementWidth(boxRef);
  const { height, numbers } = SIZE[useBreakpoint() === 'phone' ? 'phone' : 'desktop'];
  const shape = width > 0 ? chartGeometry(points, width, height, numbers) : null;

  return (
    <div ref={boxRef} className="w-full contain-inline-size" style={{ height }}>
      {/* Its measured width trails the window as it narrows, and a phone turned upright would zoom out to fit the old one. */}
      {shape && (
        <svg width={width} height={height} role="img" aria-label={`Speed ${trend(points)} ${span}`} className="block max-w-full overflow-visible">
          <ChartPlot shape={shape} />
        </svg>
      )}
    </div>
  );
};
