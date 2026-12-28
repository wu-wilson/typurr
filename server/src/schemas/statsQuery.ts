import { z } from 'zod';

import { WordListSchema } from './fields';

import { MODE_LENGTHS } from '../constants';

const STATS_RANGES = ['today', '7d', '30d', 'all'] as const;

export const StatsQuerySchema = z
  .object({
    mode: z.enum(['time', 'words']),
    length: z.coerce.number().int(),
    punctuation: z.enum(['true', 'false']).transform((value) => value === 'true'),
    numbers: z.enum(['true', 'false']).transform((value) => value === 'true'),
    wordList: WordListSchema.default('english'),
    range: z.enum(STATS_RANGES),
  })
  .refine((combo) => MODE_LENGTHS[combo.mode].some((length) => length === combo.length));

export type StatsQuery = z.infer<typeof StatsQuerySchema>;
export type StatsRange = StatsQuery['range'];
