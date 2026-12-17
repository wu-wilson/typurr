import { Router } from 'express';

import { testsLimiter } from '../middleware/rateLimiter';
import { sessionOf } from '../middleware/session';
import { TestBodySchema } from '../schemas/testBody';
import { saveTest } from '../services/tests';
import { updateTimeZone } from '../services/users';

import { formatIssues } from '../lib/formatIssues';

/** Tests route: `POST /api/tests` saves the test that just ended and answers its result, the balance and today's slots left. */
export const testsRouter = Router();

testsRouter.post('/tests', testsLimiter, async (req, res) => {
  const { userId } = sessionOf(res);
  const parsed = TestBodySchema.safeParse(req.body);
  if (!parsed.success) {
    console.warn(`Invalid test: ${formatIssues(parsed.error.issues)}`);
    res.status(400).json({ error: 'Invalid test' });
    return;
  }
  await updateTimeZone(userId, parsed.data.timeZone);
  res.json(await saveTest(userId, parsed.data.test));
});
