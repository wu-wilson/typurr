import { z } from 'zod';

import { CatIdSchema } from './fields';

import { SEATS } from '../constants';

/** Body of `PUT /api/me/out`: who's out in the cafe, in seat order, eight at most and each once. */
export const SeatsBodySchema = z.object({
  out: z
    .array(CatIdSchema)
    .max(SEATS)
    .refine((ids) => new Set(ids).size === ids.length),
});
