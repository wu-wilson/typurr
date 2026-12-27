import { chartShape } from '../Results/chart';

import type { ChartPoint, ChartShape } from '../Results/chart';

const SPEED_STEPS = [5, 10, 15, 20, 25, 30, 40, 50, 100, 200];

const TEST_STEPS = [1, 5, 10, 25];

function speedTicks(values: readonly number[]): number[] {
  const low = Math.max(0, Math.min(...values) - 2);
  const high = Math.max(...values) + 2;
  const fits = (step: number): boolean => Math.floor(low / step) * step + 3 * step >= high;
  const step = SPEED_STEPS.find(fits) ?? SPEED_STEPS[SPEED_STEPS.length - 1];
  const bottom = Math.floor(low / step) * step;
  return [0, 1, 2, 3].map((index) => bottom + index * step);
}

function testNumbers(count: number, maxNumbers: number): number[] {
  const step = TEST_STEPS.find((each) => count / each <= maxNumbers) ?? TEST_STEPS[TEST_STEPS.length - 1];
  const multiples = Array.from({ length: Math.floor(count / step) }, (_, index) => (index + 1) * step).filter((value) => value > 1);
  const last = multiples.at(-1) ?? 1;
  return [1, ...multiples, ...(count - last >= step / 2 ? [count] : [])];
}

export function chartGeometry(points: readonly ChartPoint[], width: number, height: number, maxNumbers: number): ChartShape {
  return chartShape(points, width, height, speedTicks(points.flatMap((point) => [point.wpm, point.raw])), testNumbers(points.length, maxNumbers));
}

export function trend(points: readonly ChartPoint[]): 'rising' | 'falling' | 'steady' {
  if (points.length < 2) return 'steady';
  const half = Math.floor(points.length / 2);
  const mean = (list: readonly ChartPoint[]): number => list.reduce((sum, point) => sum + point.wpm, 0) / list.length;
  const change = mean(points.slice(half)) - mean(points.slice(0, half));
  if (Math.abs(change) < 1) return 'steady';
  return change > 0 ? 'rising' : 'falling';
}
