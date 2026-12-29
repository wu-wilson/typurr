import React, { Fragment, useLayoutEffect, useMemo, useRef, useState } from 'react';

import { chartGeometry, PAD } from './chart';

import { useElementWidth } from '../../hooks/useElementWidth';

import { counted, formatSpeed } from '../../lib/format';
import { roomOver } from '../../lib/geometry';

import type { ChartShape } from './chart';
import type { SpeedPoint } from '../Test/speed';

const TIP_GAP = 12;
const TIP_RISE = 6;
const HALF_ERROR_MARK = 3;

function tipLeft(x: number, tipWidth: number, chartWidth: number, above: boolean): number {
  if (above) return Math.max(0, Math.min(x - tipWidth / 2, chartWidth - tipWidth));
  return x + TIP_GAP + tipWidth <= chartWidth ? x + TIP_GAP : Math.max(0, x - TIP_GAP - tipWidth);
}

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

interface SpeedChartProps {
  points: SpeedPoint[];
  phone: boolean;
}

export const SpeedChart: React.FC<SpeedChartProps> = ({ points, phone }) => {
  const boxRef = useRef<HTMLDivElement>(null);
  const width = useElementWidth(boxRef);
  const height = phone ? 96 : 150;
  const [picked, setPicked] = useState<number | null>(null);
  const tipRef = useRef<HTMLParagraphElement>(null);
  const [tipWidth, setTipWidth] = useState(0);
  const [tipHeight, setTipHeight] = useState(0);
  const [roomAbove, setRoomAbove] = useState(0);
  const above = phone && roomAbove >= tipHeight + TIP_RISE;
  const geometry = useMemo(() => chartGeometry(points, width, height, phone), [points, width, height, phone]);
  const point = picked === null ? null : points[picked];
  const slowest = formatSpeed(Math.min(...points.map((item) => item.wpm)));
  const fastest = formatSpeed(Math.max(...points.map((item) => item.wpm)));
  const errorSeconds = points.filter((item) => item.errors > 0).length;

  useLayoutEffect(() => {
    if (!tipRef.current) return;
    const tip = tipRef.current.getBoundingClientRect();
    setTipWidth(tip.width);
    setTipHeight(tip.height);
  }, [picked]);

  const handlePointer = (event: React.PointerEvent): void => {
    const box = boxRef.current;
    if (!box) return;
    const x = event.clientX - box.getBoundingClientRect().left;
    const nearest = geometry.xs.reduce((best, at, index) => (Math.abs(at - x) < Math.abs(geometry.xs[best] - x) ? index : best), 0);
    setPicked(nearest);
    setRoomAbove(roomOver(box));
  };

  return (
    <div ref={boxRef} className="relative mt-2 touch-pan-y touch-pinch-zoom md:mt-3.5" style={{ height }} onPointerMove={handlePointer} onPointerDown={handlePointer} onPointerLeave={() => setPicked(null)}>
      <ChartPlot shape={geometry} label={`Speed each second, ${slowest} to ${fastest} wpm, with errors in ${errorSeconds} of ${counted(points.length, 'second')}`}>
        <path
          d={points
            .map((item, index) => (item.errors > 0 ? `M${geometry.xs[index] - HALF_ERROR_MARK} ${geometry.y(item.raw) - HALF_ERROR_MARK}l6 6m0 -6l-6 6` : ''))
            .join('')}
          className="stroke-err"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        {point && picked !== null && (
          <g aria-hidden="true">
            <path d={`M${geometry.xs[picked]} 0V${height - PAD.bottom}`} className="stroke-line-strong" />
            <circle cx={geometry.xs[picked]} cy={geometry.y(point.raw)} r="3" className="fill-line-strong" />
            <circle cx={geometry.xs[picked]} cy={geometry.y(point.wpm)} r="3.5" className="fill-acc" />
          </g>
        )}
      </ChartPlot>
      {!phone && <ChartLegend errors className="absolute -top-1 right-0" />}
      {point && picked !== null && (
        <p
          ref={tipRef}
          aria-hidden="true"
          className={`tip pointer-events-none w-max max-w-full ${above ? '' : 'top-2'}`}
          style={{ left: tipLeft(geometry.xs[picked], tipWidth, width, above), bottom: above ? `calc(100% + ${TIP_RISE}px)` : undefined }}
        >
          <b className="font-medium">Second {point.second}</b>
          <br />
          <span className="text-[color-mix(in_srgb,white_70%,transparent)]">
            {formatSpeed(point.wpm)} wpm, {formatSpeed(point.raw)} raw, {counted(point.errors, 'error')}
          </span>
        </p>
      )}
    </div>
  );
};
