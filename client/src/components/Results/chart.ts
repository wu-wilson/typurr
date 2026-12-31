import { chartShape } from '../common/chartShape';

import type { ChartShape } from '../common/chartShape';

const SPEED_STEPS = [5, 10, 15, 20, 25, 30, 40, 50, 60, 75, 100, 150, 200, 250];
const SECOND_STEPS = [5, 10, 15, 20, 30, 60, 120, 300];
const MAX_STEPS = 7;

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
  const step = SECOND_STEPS.find((each) => last / each <= MAX_STEPS) ?? SECOND_STEPS[SECOND_STEPS.length - 1];
  const crowdsLast = (second: number): boolean => last - second < step / 2;
  const between = Array.from({ length: Math.floor(last / step) }, (_, index) => (index + 1) * step).filter((second) => !crowdsLast(second));
  return [1, ...between, last];
}

export function chartGeometry(lines: readonly (readonly number[])[], width: number, height: number, phone: boolean): ChartShape {
  const speeds = lines.flat();
  const seconds = Math.max(...lines.map((line) => line.length));
  const ticks = speedTicks(Math.min(...speeds), Math.max(...speeds), phone ? 3 : 4);
  return chartShape(seconds, width, height, ticks, secondTicks(seconds, phone));
}
