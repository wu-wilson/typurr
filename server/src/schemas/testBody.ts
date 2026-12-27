import { z } from 'zod';

import { TimeZoneSchema } from './fields';
import { TestInputSchema } from './testInput';

export const TestBodySchema = z.object({
  test: TestInputSchema,
  timeZone: TimeZoneSchema,
});
