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
  speeds: Tick[];
  labels: Tick[];
  left: number;
  right: number;
  labelY: number;
  xs: number[];
  y: (speed: number) => number;
}

function sharpLineAt(y: number): number {
  return Math.round(y) + 0.5;
}

export function chartShape(count: number, width: number, height: number, speeds: readonly number[], numbered: readonly number[]): ChartShape {
  const { left } = PAD;
  const right = Math.max(left, width - PAD.right);
  const plot = height - PAD.top - PAD.bottom;
  const low = speeds[0];
  const high = speeds[speeds.length - 1];
  const xs = Array.from({ length: count }, (_, index) => (count === 1 ? (left + right) / 2 : left + (index / (count - 1)) * (right - left)));
  const y = (speed: number): number => PAD.top + ((high - speed) / (high - low)) * plot;
  return {
    width,
    height,
    speeds: speeds.map((value) => ({ value, at: sharpLineAt(y(value)) })),
    labels: numbered.map((value) => ({ value, at: xs[value - 1] })),
    left,
    right,
    labelY: height - 4,
    xs,
    y,
  };
}

export function speedLine({ xs, y }: ChartShape, speeds: readonly number[]): string {
  return speeds.map((speed, index) => `${index === 0 ? 'M' : 'L'}${xs[index].toFixed(1)} ${y(speed).toFixed(1)}`).join(' ');
}
