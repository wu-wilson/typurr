import { z } from 'zod';

import { lengthFitsMode } from './fields';

import { MODES } from '../constants';

const STATS_RANGES = ['today', '7d', '30d', 'all'] as const;

export const StatsQuerySchema = z
  .object({
    mode: z.enum(MODES),
    length: z.coerce.number().int(),
    punctuation: z.enum(['true', 'false']).transform((value) => value === 'true'),
    numbers: z.enum(['true', 'false']).transform((value) => value === 'true'),
    range: z.enum(STATS_RANGES),
  })
  .refine(lengthFitsMode);

export type StatsQuery = z.infer<typeof StatsQuerySchema>;
export type StatsRange = StatsQuery['range'];
