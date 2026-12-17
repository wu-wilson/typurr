import { z } from 'zod';

/** Body of `POST /api/boxes`: the browser's idempotency key, and which kind of box. */
export const OpenBoxBodySchema = z.object({
  requestId: z.uuid(),
  kind: z.enum(['starter', 'shop']),
});
