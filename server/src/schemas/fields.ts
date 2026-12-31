import { z } from 'zod';

import { MODE_LENGTHS } from '../constants';

import type { Mode } from '../constants';

export const CatIdSchema = z.string().max(32).regex(/^[a-z]+$/);
export const SubSchema = z.string().max(255).regex(/^[!-~]+$/);
export const TimeZoneSchema = z.string().max(64);

export function lengthFitsMode({ mode, length }: { mode: Mode; length: number }): boolean {
  return MODE_LENGTHS[mode].some((allowed) => allowed === length);
}
