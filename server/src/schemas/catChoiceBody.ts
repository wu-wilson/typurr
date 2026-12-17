import { z } from 'zod';

import { CatIdSchema } from './fields';

/** Body of `PUT /api/me/worn` and `PUT /api/me/profile`: the cat to wear or to show as the profile picture. */
export const CatChoiceBodySchema = z.object({
  catId: CatIdSchema,
});
