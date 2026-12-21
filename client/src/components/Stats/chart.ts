import { linePath, PAD } from '../Results/chart';

import type { ChartShape } from '../Results/chart';

/** One point on the speed chart, a test. */
export interface ChartPoint {
  wpm: number;
  raw: number;
}

/** Gridline steps in wpm, smallest first. The first whose four gridlines, a step apart, span both lines wins. */
const SPEED_STEPS = [5, 10, 15, 20, 25, 30, 40, 50, 100, 200];

/** Steps between the tests' numbers along the bottom, smallest first. */
const TEST_STEPS = [1, 5, 10, 25];

/**
 * Picks the speeds of the chart's four gridlines.
 * @param values - Every wpm and raw on the chart
 * @returns Four round speeds a step apart, bottom up, spanning the values with a little room above and below
 */
function speedTicks(values: readonly number[]): number[] {
  const low = Math.max(0, Math.min(...values) - 2);
  const high = Math.max(...values) + 2;
  const fits = (step: number): boolean => Math.floor(low / step) * step + 3 * step >= high;
  // Past them, a step of half the span or more fits, since the bottom gridline sits less than a step under the slowest.
  const step = SPEED_STEPS.find(fits) ?? Math.ceil((high - low) / 200) * 100;
  const bottom = Math.floor(low / step) * step;
  return [0, 1, 2, 3].map((index) => bottom + index * step);
}

/**
 * Picks the tests to number along the chart's bottom.
 * @param count - Tests on the chart
 * @param most - The most numbers that fit
 * @returns The first, then every step, then the last when the one before doesn't crowd it
 */
function testNumbers(count: number, most: number): number[] {
  const step = TEST_STEPS.find((each) => count / each <= most) ?? TEST_STEPS[TEST_STEPS.length - 1];
  const multiples = Array.from({ length: Math.floor(count / step) }, (_, index) => (index + 1) * step).filter((value) => value > 1);
  const last = multiples.at(-1) ?? 1;
  return [1, ...multiples, ...(count - last >= step / 2 ? [count] : [])];
}

/**
 * Lays the speed chart out at a size.
 * @param points - The points, oldest first, spread evenly across the plot
 * @param width - The chart's width in px
 * @param height - The chart's height in px
 * @param most - The most tests to number along the bottom
 * @returns The lines, four round gridlines that span both lines, the tests numbered along the bottom, a lone test's
 *   dot, the plot's edges and the numbers' baseline
 */
export function chartGeometry(points: readonly ChartPoint[], width: number, height: number, most: number): ChartShape {
  const ticks = speedTicks(points.flatMap((point) => [point.wpm, point.raw]));
  const plotWidth = width - PAD.left - PAD.right;
  const plotHeight = height - PAD.top - PAD.bottom;
  const x = (index: number): number => PAD.left + (points.length === 1 ? plotWidth / 2 : (index / (points.length - 1)) * plotWidth);
  const y = (value: number): number => PAD.top + plotHeight - ((value - ticks[0]) / (ticks[3] - ticks[0])) * plotHeight;
  const line = (pick: (point: ChartPoint) => number): string => linePath(points.map((point, index): [number, number] => [x(index), y(pick(point))]));
  return {
    wpm: line((point) => point.wpm),
    raw: line((point) => point.raw),
    speeds: ticks.map((value) => ({ value, at: Math.round(y(value)) + 0.5 })),
    labels: testNumbers(points.length, most).map((value) => ({ value, at: x(value - 1) })),
    dot: points.length === 1 ? { x: x(0), y: y(points[0].wpm) } : null,
    left: PAD.left,
    right: width - PAD.right,
    base: height - 4,
  };
}

/**
 * Whether speed rose, fell or held across the points, for the chart's spoken name.
 * @param points - The points, oldest first
 * @returns rising, falling or steady
 */
export function trend(points: readonly ChartPoint[]): 'rising' | 'falling' | 'steady' {
  if (points.length < 2) return 'steady';
  const half = Math.floor(points.length / 2);
  const mean = (list: readonly ChartPoint[]): number => list.reduce((sum, point) => sum + point.wpm, 0) / list.length;
  const change = mean(points.slice(half)) - mean(points.slice(0, half));
  if (Math.abs(change) < 1) return 'steady';
  return change > 0 ? 'rising' : 'falling';
}
