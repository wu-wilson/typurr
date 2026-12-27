import { z } from 'zod';

import { CatIdSchema } from './fields';

import { SEATS } from '../constants';

export const SeatsBodySchema = z.object({
  out: z
    .array(CatIdSchema)
    .max(SEATS)
    .refine((ids) => new Set(ids).size === ids.length),
});
