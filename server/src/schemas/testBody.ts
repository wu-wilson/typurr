import { z } from 'zod';

import { TimeZoneSchema } from './fields';
import { TestInputSchema } from './testInput';

/** Body of `POST /api/tests`: the test that just ended, and the device's time zone, which sets the local day it earns on. */
export const TestBodySchema = z.object({
  test: TestInputSchema,
  timeZone: TimeZoneSchema,
});
