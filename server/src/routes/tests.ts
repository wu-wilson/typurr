import { Router } from 'express';

import { testsLimiter } from '../middleware/rateLimiter';
import { sessionOf } from '../middleware/session';
import { TestBodySchema } from '../schemas/testBody';
import { saveTest } from '../services/tests';
import { updateTimeZone } from '../services/users';

import { parseInput } from '../lib/parseInput';

export const testsRouter = Router();

testsRouter.post('/tests', testsLimiter, async (req, res) => {
  const { userId } = sessionOf(res);
  const { test, timeZone, challenge } = parseInput(TestBodySchema, req.body, 'test');
  await updateTimeZone(userId, timeZone);
  res.json(await saveTest(userId, test, challenge));
});
