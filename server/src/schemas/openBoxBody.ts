import { z } from 'zod';

export const OpenBoxBodySchema = z.object({
  requestId: z.uuid(),
  kind: z.enum(['starter', 'shop']),
});

export type BoxKind = z.infer<typeof OpenBoxBodySchema>['kind'];
