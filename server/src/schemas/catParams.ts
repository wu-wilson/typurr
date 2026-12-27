import { z } from 'zod';

import { CatIdSchema } from './fields';

export const CatParamsSchema = z.object({
  id: CatIdSchema,
});
