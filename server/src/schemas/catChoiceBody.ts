import { z } from 'zod';

import { CatIdSchema } from './fields';

export const CatChoiceBodySchema = z.object({
  catId: CatIdSchema,
});
