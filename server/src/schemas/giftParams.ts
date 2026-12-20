import { z } from 'zod';

/** The largest Postgres `integer`, a gift id's type. */
const MAX_INTEGER = 2_147_483_647;

/** Route params of `POST /api/gifts/:id/claim`: the gift's id, a positive Postgres `integer` in plain digits. */
export const GiftParamsSchema = z.object({
  id: z.string().regex(/^\d+$/).transform(Number).pipe(z.number().min(1).max(MAX_INTEGER)),
});
