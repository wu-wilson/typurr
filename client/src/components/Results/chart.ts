import type { SpeedPoint } from '../Test/speed';

/** The plot's padding inside the chart (px): the speed axis's labels at the left, the seconds' under it. */
const PAD = { left: 30, right: 12, top: 8, bottom: 20 };

/** The steps the speed axis may take. The smallest whose ticks span the test's speeds wins. */
const SPEED_STEPS = [5, 10, 15, 20, 25, 30, 40, 50, 60, 75, 100, 150, 200, 250];

/** The steps the seconds may be labeled at. The smallest that labels seven or fewer wins. */
const SECOND_STEPS = [5, 10, 15, 20, 30, 60, 120, 300];

/** A label on an axis, and where it sits along it (px). */
interface Tick {
  value: number;
  at: number;
}

/** The speed chart drawn at a size: its lines and axes, where each second sits, and a lone second's dot. */
interface ChartGeometry {
  /** SVG path data for the net speed line. */
  wpm: string;
  /** SVG path data for the raw speed line. */
  raw: string;
  /** The speed axis's ticks, each with its gridline's y. */
  speeds: Tick[];
  /** The seconds labeled under the plot, each with its x. */
  seconds: Tick[];
  /** Each second's x. */
  xs: number[];
  /** A speed's y. */
  y: (speed: number) => number;
  /** Where a lone second's speed sits, since one point draws no line. */
  dot: { x: number; y: number } | null;
  /** Where the plot's gridlines start and end (px). */
  left: number;
  right: number;
  /** Where the seconds' labels sit (px). */
  base: number;
}

/**
 * The speed axis's ticks, evenly stepped.
 * @param low - The slowest speed shown
 * @param high - The fastest speed shown
 * @param count - How many ticks
 * @returns The ticks' values from the lowest up, starting at or under the slowest speed but never below 0, and ending
 *   on a step at or over the fastest
 */
function speedTicks(low: number, high: number, count: number): number[] {
  const span = count - 1;
  const top = (step: number): number => Math.max(Math.ceil(high / step) * step, span * step);
  const step = SPEED_STEPS.find((each) => top(each) - span * each <= low) ?? SPEED_STEPS[SPEED_STEPS.length - 1];
  return Array.from({ length: count }, (_, index) => top(step) - (span - index) * step);
}

/**
 * The seconds labeled under the plot.
 * @param first - The first second
 * @param last - The last second
 * @param phone - Whether it's a phone's narrow chart, which labels only the first, the middle and the last
 * @returns The first and the last, and between them every step that isn't crowding the last
 */
function secondTicks(first: number, last: number, phone: boolean): number[] {
  if (last - first < 2) return [...new Set([first, last])];
  if (phone) return [first, Math.round((first + last) / 2), last];
  const step = SECOND_STEPS.find((each) => last / each <= 7) ?? SECOND_STEPS[SECOND_STEPS.length - 1];
  const between = Array.from({ length: Math.floor(last / step) }, (_, index) => (index + 1) * step).filter((second) => second > first && last - second >= step / 2);
  return [first, ...between, last];
}

/**
 * Lays out the speed chart: speed up the left from a stepped floor, and the seconds spread evenly across the width.
 * @param points - The test's seconds, at least one
 * @param width - The chart's width (px)
 * @param height - Its height (px)
 * @param phone - Whether it's a phone's narrow chart, with three speed ticks rather than four and three seconds labeled
 * @returns The geometry
 */
export function chartGeometry(points: readonly SpeedPoint[], width: number, height: number, phone: boolean): ChartGeometry {
  const speeds = points.flatMap((point) => [point.wpm, point.raw]);
  const values = speedTicks(Math.min(...speeds), Math.max(10, ...speeds), phone ? 3 : 4);
  const low = values[0];
  const high = values[values.length - 1];
  const left = PAD.left;
  const right = Math.max(left, width - PAD.right);
  const plot = height - PAD.top - PAD.bottom;
  const first = points[0].second;
  const last = points[points.length - 1].second;
  const x = (second: number): number => (last === first ? (left + right) / 2 : left + ((second - first) / (last - first)) * (right - left));
  const y = (speed: number): number => PAD.top + ((high - speed) / (high - low)) * plot;
  const line = (pick: (point: SpeedPoint) => number): string =>
    points.map((point, index) => `${index === 0 ? 'M' : 'L'}${x(point.second).toFixed(1)} ${y(pick(point)).toFixed(1)}`).join(' ');
  return {
    wpm: line((point) => point.wpm),
    raw: line((point) => point.raw),
    // Gridlines on the half pixel, so each draws one pixel sharp.
    speeds: values.map((value) => ({ value, at: Math.round(y(value)) + 0.5 })),
    seconds: secondTicks(first, last, phone).map((second) => ({ value: second, at: x(second) })),
    xs: points.map((point) => x(point.second)),
    y,
    dot: points.length === 1 ? { x: x(first), y: y(points[0].wpm) } : null,
    left,
    right,
    base: height - 4,
  };
}
