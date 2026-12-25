/** A speed chart's padding around its plot (px): the speed axis's labels at the left, and the labels along the bottom. */
export const PAD = { left: 30, right: 12, top: 8, bottom: 20 };

/** The steps the speed axis may take. The smallest whose ticks span the test's speeds wins. */
const SPEED_STEPS = [5, 10, 15, 20, 25, 30, 40, 50, 60, 75, 100, 150, 200, 250];

/** The steps the seconds may be labeled at. The smallest that labels seven or fewer after the first wins. */
const SECOND_STEPS = [5, 10, 15, 20, 30, 60, 120, 300];

/** One point on a speed chart: a second of a result, or on Stats a test. */
export interface ChartPoint {
  wpm: number;
  raw: number;
}

/** A label on an axis, and where it sits along it (px). */
interface Tick {
  value: number;
  at: number;
}

/** A speed chart laid out at a size, as a result's and Stats' both draw it: two lines, the axes and a lone point's dot. */
export interface ChartShape {
  /** Its size (px). */
  width: number;
  height: number;
  /** SVG path data for the net speed line. */
  wpm: string;
  /** SVG path data for the raw speed line. */
  raw: string;
  /** The speed axis's ticks, each with its gridline's y, on the half pixel so each draws one pixel sharp. */
  speeds: Tick[];
  /** The points numbered along the bottom, from 1, each with its x. */
  labels: Tick[];
  /** Where a lone point sits, since one point draws no line. */
  dot: { x: number; y: number } | null;
  /** Where the plot's gridlines start and end (px). */
  left: number;
  right: number;
  /** Where the labels along the bottom sit (px). */
  base: number;
  /** Each point's x. */
  xs: number[];
  /** A speed's y. */
  y: (speed: number) => number;
}

/**
 * Lays out a speed chart, its points spread evenly across the width.
 * @param points - The points, at least one
 * @param width - The chart's width (px)
 * @param height - Its height (px)
 * @param speeds - The speed axis's ticks, from the lowest up, which span both lines
 * @param numbered - The points to number along the bottom, from 1
 * @returns The chart's shape
 */
export function chartShape(points: readonly ChartPoint[], width: number, height: number, speeds: readonly number[], numbered: readonly number[]): ChartShape {
  const { left } = PAD;
  const right = Math.max(left, width - PAD.right);
  const plot = height - PAD.top - PAD.bottom;
  const low = speeds[0];
  const high = speeds[speeds.length - 1];
  const xs = points.map((_, index) => (points.length === 1 ? (left + right) / 2 : left + (index / (points.length - 1)) * (right - left)));
  const y = (speed: number): number => PAD.top + ((high - speed) / (high - low)) * plot;
  const line = (pick: (point: ChartPoint) => number): string =>
    points.map((point, index) => `${index === 0 ? 'M' : 'L'}${xs[index].toFixed(1)} ${y(pick(point)).toFixed(1)}`).join(' ');
  return {
    width,
    height,
    wpm: line((point) => point.wpm),
    raw: line((point) => point.raw),
    speeds: speeds.map((value) => ({ value, at: Math.round(y(value)) + 0.5 })),
    labels: numbered.map((value) => ({ value, at: xs[value - 1] })),
    dot: points.length === 1 ? { x: xs[0], y: y(points[0].wpm) } : null,
    left,
    right,
    base: height - 4,
    xs,
    y,
  };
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
  // Past those steps the ticks start at 0, as when a phone's dictation lands a whole phrase in one second.
  const step = SPEED_STEPS.find((each) => top(each) - span * each <= low) ?? Math.ceil(high / span / 100) * 100;
  return Array.from({ length: count }, (_, index) => top(step) - (span - index) * step);
}

/**
 * The seconds labeled under the plot.
 * @param last - The last second
 * @param phone - Whether it's a phone's narrow chart, which labels only the first, the middle and the last
 * @returns The first and the last, and between them every step that isn't crowding the last
 */
function secondTicks(last: number, phone: boolean): number[] {
  if (last < 3) return last === 1 ? [1] : [1, last];
  if (phone) return [1, Math.round((1 + last) / 2), last];
  const step = SECOND_STEPS.find((each) => last / each <= 7) ?? SECOND_STEPS[SECOND_STEPS.length - 1];
  const between = Array.from({ length: Math.floor(last / step) }, (_, index) => (index + 1) * step).filter((second) => last - second >= step / 2);
  return [1, ...between, last];
}

/**
 * Lays out a result's speed chart: speed up the left from a stepped floor, and the seconds along the bottom.
 * @param points - The test's seconds, at least one
 * @param width - The chart's width (px)
 * @param height - Its height (px)
 * @param phone - Whether it's a phone's narrow chart, with three speed ticks rather than four and three seconds labeled
 * @returns The chart's shape
 */
export function chartGeometry(points: readonly ChartPoint[], width: number, height: number, phone: boolean): ChartShape {
  const speeds = points.flatMap((point) => [point.wpm, point.raw]);
  const ticks = speedTicks(Math.min(...speeds), Math.max(...speeds), phone ? 3 : 4);
  return chartShape(points, width, height, ticks, secondTicks(points.length, phone));
}
