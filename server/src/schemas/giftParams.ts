import { z } from 'zod';

const MAX_POSTGRES_INTEGER = 2_147_483_647;

export const GiftParamsSchema = z.object({
  id: z.string().regex(/^\d+$/).transform(Number).pipe(z.number().min(1).max(MAX_POSTGRES_INTEGER)),
});
