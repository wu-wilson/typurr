import { z } from 'zod';

import { CatIdSchema } from './fields';

/** Route params of `GET /api/cats/:id`, where an id that can't be a cat's reads as one not met. */
export const CatParamsSchema = z.object({
  id: CatIdSchema,
});
