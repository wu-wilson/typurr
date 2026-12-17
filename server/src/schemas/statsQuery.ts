import { z } from 'zod';

import { MODE_LENGTHS } from '../constants';

/** The ranges the stats cover: today, the last 7 or 30 local days, or all time. */
const STATS_RANGES = ['today', '7d', '30d', 'all'] as const;

/** Query of `GET /api/stats`: one combination of mode, length, punctuation and numbers, and a range, all time by default. */
export const StatsQuerySchema = z
  .object({
    mode: z.enum(['time', 'words']),
    length: z.coerce.number().int(),
    punctuation: z.enum(['true', 'false']).transform((value) => value === 'true'),
    numbers: z.enum(['true', 'false']).transform((value) => value === 'true'),
    range: z.enum(STATS_RANGES).default('all'),
  })
  .refine((combo) => MODE_LENGTHS[combo.mode].some((length) => length === combo.length));

/** One combination of mode, length, punctuation and numbers, and the range its stats cover. */
export type StatsQuery = z.infer<typeof StatsQuerySchema>;

/** A range the stats cover. */
export type StatsRange = StatsQuery['range'];
