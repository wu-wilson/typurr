import React, { Fragment, useLayoutEffect, useMemo, useRef, useState } from 'react';

import { chartGeometry, PAD } from './chart';

import { useElementWidth } from '../../hooks/useElementWidth';

import { counted, formatSpeed } from '../../lib/format';
import { roomOver } from '../../lib/geometry';

import type { ChartShape } from './chart';
import type { SpeedPoint } from '../Test/speed';

/** The tip's distance from the second it reads (px). */
const TIP_GAP = 12;

/** A phone's tip's distance above the chart (px). */
const TIP_RISE = 6;

/** Half an error mark's width (px). */
const MARK = 3;

/**
 * Places a second's tip clear of its line: above the chart, or beside it, after it where it fits, else before it.
 * @param x - The second's x (px)
 * @param tip - The tip's width (px), the chart's at most
 * @param width - The chart's width (px)
 * @param above - Whether the tip sits above the chart, centered on the second
 * @returns The tip's left (px), which keeps it inside the chart, over its line where neither side has room
 */
function tipLeft(x: number, tip: number, width: number, above: boolean): number {
  if (above) return Math.max(0, Math.min(x - tip / 2, width - tip));
  return x + TIP_GAP + tip <= width ? x + TIP_GAP : Math.max(0, x - TIP_GAP - tip);
}

interface ChartLegendProps {
  /** Keys the errors' mark too, as the results' chart has. */
  errors?: boolean;
  className?: string;
}

/**
 * A speed chart's key: wpm and raw as short lines, and errors as a mark on a chart that marks them.
 * @param props - Whether it keys errors, and classes for where it sits
 * @returns The key
 */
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
  /** The chart laid out at its size. */
  shape: ChartShape;
  /** Its spoken name. */
  label: string;
  /** What else it draws, over the lines, like a result's errors. */
  children?: React.ReactNode;
}

/**
 * A speed chart's plot, as a result's and Stats' both draw it: the axes, raw as a fine line and wpm in the accent over it.
 * @param props - The chart laid out at its size, its spoken name, and what else it draws
 * @returns The chart's SVG, with a lone point's dot where one point draws no line
 */
export const ChartPlot: React.FC<ChartPlotProps> = ({ shape, label, children }) => (
  // Its measured width trails the window as it narrows and never takes the paper's, so the drawing shrinks to fit. A phone
  // turned upright would otherwise zoom out to fit the old width, and a printout would cut the chart off.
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
        <text key={value} x={at} y={shape.base} textAnchor="middle">
          {value}
        </text>
      ))}
    </g>
    <path d={shape.raw} fill="none" className="stroke-line-strong" strokeWidth="1.25" strokeLinejoin="round" />
    <path d={shape.wpm} fill="none" className="stroke-acc" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
    {shape.dot && <circle cx={shape.dot.x} cy={shape.dot.y} r="3" className="fill-acc" />}
    {children}
  </svg>
);

interface SpeedChartProps {
  points: SpeedPoint[];
  /** A phone's: 96px tall with three speed ticks, no key and its tip above. Otherwise 150px with four and the key. */
  phone: boolean;
}

/**
 * Speed across the test: net speed in the accent, raw as a fine line behind it, and errors marked on the raw line.
 * @param props - The seconds and whether it's a phone's
 * @returns The chart, which snaps to the second under a hover or a dragged finger to read its numbers
 */
export const SpeedChart: React.FC<SpeedChartProps> = ({ points, phone }) => {
  const boxRef = useRef<HTMLDivElement>(null);
  const width = useElementWidth(boxRef);
  const height = phone ? 96 : 150;
  const [picked, setPicked] = useState<number | null>(null);
  const tipRef = useRef<HTMLParagraphElement>(null);
  const [tipWidth, setTipWidth] = useState(0);
  const [tipHeight, setTipHeight] = useState(0);
  // How far the chart sits under the header (px), as of the last pointer move.
  const [room, setRoom] = useState(0);
  // A phone's chart is too narrow to keep the tip beside every second, so it sits above, where a dragging finger
  // doesn't cover it, unless a scroll has brought the chart up under the header.
  const above = phone && room >= tipHeight + TIP_RISE;
  const geometry = useMemo(() => chartGeometry(points, width, height, phone), [points, width, height, phone]);
  const point = picked === null ? null : points[picked];
  const slowest = formatSpeed(Math.min(...points.map((item) => item.wpm)));
  const fastest = formatSpeed(Math.max(...points.map((item) => item.wpm)));
  const errorSeconds = points.filter((item) => item.errors > 0).length;

  // The tip is as big as its numbers, so it's measured before paint to keep it inside the chart and clear of the
  // header. Unrounded, so a tip that just fits after its second isn't sent before it.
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
    setRoom(roomOver(box));
  };

  return (
    <div ref={boxRef} className="relative mt-2 touch-pan-y md:mt-3.5" style={{ height }} onPointerMove={handlePointer} onPointerDown={handlePointer} onPointerLeave={() => setPicked(null)}>
      <ChartPlot shape={geometry} label={`Speed each second, ${slowest} to ${fastest} wpm, with errors in ${errorSeconds} of ${counted(points.length, 'second')}`}>
        <path
          d={points
            .map((item, index) => (item.errors > 0 ? `M${geometry.xs[index] - MARK} ${geometry.y(item.raw) - MARK}l6 6m0 -6l-6 6` : ''))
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
      {/* Drawn over the chart, whose top gridline and tallest peaks can pass behind it. */}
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
