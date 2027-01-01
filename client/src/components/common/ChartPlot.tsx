import React, { Fragment } from 'react';

import { speedLine } from './chartShape';

import type { ChartPoint, ChartShape } from './chartShape';

interface ChartLegendProps {
  errors?: boolean;
  className?: string;
}

export const ChartLegend: React.FC<ChartLegendProps> = ({ errors = false, className = '' }) => (
  <div aria-hidden="true" className={`flex items-center gap-3.5 text-caption text-ink-3 ${className}`}>
    <span className="flex items-center gap-1.5">
      <i className="block h-0.5 w-3 rounded-px bg-acc" />
      wpm
    </span>
    <span className="flex items-center gap-1.5">
      <i className="block h-0.5 w-3 rounded-px bg-line-strong" />
      raw
    </span>
    {errors && (
      <span className="flex items-center gap-1.5">
        <svg width="8" height="8" className="block stroke-err">
          <path d="M1 1l6 6M7 1l-6 6" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
        errors
      </span>
    )}
  </div>
);

interface ChartGridProps {
  shape: ChartShape;
  label: string;
  children: React.ReactNode;
}

export const ChartGrid: React.FC<ChartGridProps> = ({ shape, label, children }) => (
  <svg width={shape.width} height={shape.height} viewBox={`0 0 ${shape.width} ${shape.height}`} role="img" aria-label={label} className="block max-w-full overflow-visible">
    <g className="fill-ink-4 font-mono text-axis" aria-hidden="true">
      {shape.speeds.map(({ value, at }) => (
        <Fragment key={value}>
          <path d={`M${shape.left} ${at}H${shape.right}`} className="stroke-line-soft" />
          <text x={shape.left - 8} y={at + 3.5} textAnchor="end">
            {value}
          </text>
        </Fragment>
      ))}
      {shape.labels.map(({ value, at }) => (
        <text key={value} x={at} y={shape.labelY} textAnchor="middle">
          {value}
        </text>
      ))}
    </g>
    {children}
  </svg>
);

interface ChartPlotProps {
  shape: ChartShape;
  points: readonly ChartPoint[];
  label: string;
  children?: React.ReactNode;
}

export const ChartPlot: React.FC<ChartPlotProps> = ({ shape, points, label, children }) => {
  const wpm = points.map((point) => point.wpm);
  const raw = points.map((point) => point.raw);

  return (
    <ChartGrid shape={shape} label={label}>
      <path d={speedLine(shape, raw)} fill="none" className="stroke-line-strong" strokeWidth="1.25" strokeLinejoin="round" />
      <path d={speedLine(shape, wpm)} fill="none" className="stroke-acc" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      {points.length === 1 && <circle cx={shape.xs[0]} cy={shape.y(wpm[0])} r="3" className="fill-acc" />}
      {children}
    </ChartGrid>
  );
};
