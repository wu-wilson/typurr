import { formatIssues } from './formatIssues';
import { HttpError } from './httpError';

import type { ZodType } from 'zod';

export function parseInput<T>(schema: ZodType<T>, input: unknown, name: string): T {
  const parsed = schema.safeParse(input);
  if (parsed.success) return parsed.data;
  console.warn(`Invalid ${name}: ${formatIssues(parsed.error.issues)}`);
  throw new HttpError(400, `Invalid ${name}`);
}
