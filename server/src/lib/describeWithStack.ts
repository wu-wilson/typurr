import { describeError } from './describeError';

export function describeWithStack(err: unknown): string {
  const lines = err instanceof Error ? (err.stack ?? '').split('\n') : [];
  return [describeError(err), ...lines.filter((line) => line.startsWith('    at '))].join('\n');
}
