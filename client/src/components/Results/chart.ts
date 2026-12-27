export const PAD = { left: 30, right: 12, top: 8, bottom: 20 };
const SPEED_STEPS = [5, 10, 15, 20, 25, 30, 40, 50, 60, 75, 100, 150, 200, 250];
const SECOND_STEPS = [5, 10, 15, 20, 30, 60, 120, 300];
const MAX_SECOND_LABELS = 7;

export interface ChartPoint {
  wpm: number;
  raw: number;
}

interface Tick {
  value: number;
  at: number;
}

export interface ChartShape {
  width: number;
  height: number;
  wpmPath: string;
  rawPath: string;
  speeds: Tick[];
  labels: Tick[];
  dot: { x: number; y: number } | null;
  left: number;
  right: number;
  labelY: number;
  xs: number[];
  y: (speed: number) => number;
}

function sharpLineAt(y: number): number {
  return Math.round(y) + 0.5;
}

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
    wpmPath: line((point) => point.wpm),
    rawPath: line((point) => point.raw),
    speeds: speeds.map((value) => ({ value, at: sharpLineAt(y(value)) })),
    labels: numbered.map((value) => ({ value, at: xs[value - 1] })),
    dot: points.length === 1 ? { x: xs[0], y: y(points[0].wpm) } : null,
    left,
    right,
    labelY: height - 4,
    xs,
    y,
  };
}

function speedTicks(low: number, high: number, count: number): number[] {
  const span = count - 1;
  const top = (step: number): number => Math.max(Math.ceil(high / step) * step, span * step);
  const stepFromZero = Math.ceil(high / span / 100) * 100;
  const step = SPEED_STEPS.find((each) => top(each) - span * each <= low) ?? stepFromZero;
  return Array.from({ length: count }, (_, index) => top(step) - (span - index) * step);
}

function secondTicks(last: number, phone: boolean): number[] {
  if (last < 3) return last === 1 ? [1] : [1, last];
  if (phone) return [1, Math.round((1 + last) / 2), last];
  const step = SECOND_STEPS.find((each) => last / each <= MAX_SECOND_LABELS) ?? SECOND_STEPS[SECOND_STEPS.length - 1];
  const crowdsLast = (second: number): boolean => last - second < step / 2;
  const between = Array.from({ length: Math.floor(last / step) }, (_, index) => (index + 1) * step).filter((second) => !crowdsLast(second));
  return [1, ...between, last];
}

export function chartGeometry(points: readonly ChartPoint[], width: number, height: number, phone: boolean): ChartShape {
  const speeds = points.flatMap((point) => [point.wpm, point.raw]);
  const ticks = speedTicks(Math.min(...speeds), Math.max(...speeds), phone ? 3 : 4);
  return chartShape(points, width, height, ticks, secondTicks(points.length, phone));
}
