import React, { useRef } from 'react';

import { chartGeometry, trend } from './chart';

import { useBreakpoint } from '../../hooks/useBreakpoint';
import { useElementWidth } from '../../hooks/useElementWidth';

import type { ChartPoint } from './chart';

/** The chart's height in px, and the most tests it numbers along the bottom, on a phone and from desktop up. */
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
    <div ref={boxRef} className="w-full [contain:inline-size]" style={{ height }}>
      {shape && (
        <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`Speed ${trend(points)} ${span}`} className="block overflow-visible">
          <g aria-hidden="true" className="fill-ink-4 font-mono text-axis">
            {shape.ticks.map(({ value, y }) => (
              <React.Fragment key={value}>
                <path d={`M${shape.left} ${y}H${shape.right}`} className="stroke-line-soft" strokeWidth={1} />
                <text x={shape.left - 8} y={y + 3.5} textAnchor="end">
                  {value}
                </text>
              </React.Fragment>
            ))}
            {shape.tests.map(({ value, x }) => (
              <text key={value} x={x} y={shape.baseline} textAnchor="middle">
                {value}
              </text>
            ))}
          </g>
          <polyline points={shape.raw} fill="none" className="stroke-line-strong" strokeWidth={1.25} strokeLinejoin="round" />
          <polyline points={shape.wpm} fill="none" className="stroke-acc" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
          {shape.dot && <circle cx={shape.dot.x} cy={shape.dot.y} r={3} className="fill-acc" />}
        </svg>
      )}
    </div>
  );
};

/**
 * The chart's key: the wpm and raw lines.
 * @returns The legend
 */
export const ChartLegend: React.FC = () => (
  <div aria-hidden="true" className="flex gap-3.5 text-caption text-ink-3">
    <span className="flex items-center gap-1.5">
      <i className="block h-0.5 w-3 rounded-px bg-acc" />
      wpm
    </span>
    <span className="flex items-center gap-1.5">
      <i className="block h-0.5 w-3 rounded-px bg-line-strong" />
      raw
    </span>
  </div>
);
