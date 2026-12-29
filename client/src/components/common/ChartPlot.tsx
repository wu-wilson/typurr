import React, { Fragment } from 'react';

import type { ChartShape } from './chartShape';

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

interface ChartPlotProps {
  shape: ChartShape;
  label: string;
  children?: React.ReactNode;
}

export const ChartPlot: React.FC<ChartPlotProps> = ({ shape, label, children }) => (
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
    <path d={shape.rawPath} fill="none" className="stroke-line-strong" strokeWidth="1.25" strokeLinejoin="round" />
    <path d={shape.wpmPath} fill="none" className="stroke-acc" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
    {shape.dot && <circle cx={shape.dot.x} cy={shape.dot.y} r="3" className="fill-acc" />}
    {children}
  </svg>
);
