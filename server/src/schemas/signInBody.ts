import { z } from 'zod';

import { TimeZoneSchema } from './fields';

/** Body of `POST /api/auth/google`: Google's ID token and the device's time zone. */
export const SignInBodySchema = z.object({
  credential: z.string().min(1).max(4096),
  timeZone: TimeZoneSchema,
});
