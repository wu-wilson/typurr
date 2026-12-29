export const PAD = { left: 30, right: 12, top: 8, bottom: 20 };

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
