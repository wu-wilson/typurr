import { Router } from 'express';

import { accountLimiter } from '../middleware/rateLimiter';
import { sessionOf } from '../middleware/session';
import { ChallengeBodySchema } from '../schemas/challengeBody';
import { makeLink } from '../services/challenges';

import { parseInput } from '../lib/parseInput';

export const challengesRouter = Router();

challengesRouter.post('/challenges', accountLimiter, async (req, res) => {
  const { userId } = sessionOf(res);
  const outcome = await makeLink(userId, parseInput(ChallengeBodySchema, req.body, 'challenge'));
  switch (outcome.status) {
    case 'made':
      res.json({ id: outcome.id });
      return;
    case 'noTest':
      res.status(404).json({ error: 'Test not found' });
      return;
    case 'refused':
      res.status(400).json({ error: 'Invalid challenge' });
      return;
  }
});
