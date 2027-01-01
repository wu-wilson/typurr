import { Router } from 'express';

import { accountLimiter, readLimiter } from '../middleware/rateLimiter';
import { sessionOf } from '../middleware/session';
import { ChallengeBodySchema } from '../schemas/challengeBody';
import { ChallengeParamsSchema } from '../schemas/challengeParams';
import { listChallenges } from '../services/challengeLists';
import { getChallenge, makeLink, markSeen } from '../services/challenges';

import { HttpError } from '../lib/httpError';
import { parseInput } from '../lib/parseInput';

export const challengesRouter = Router();

challengesRouter.post('/challenges', accountLimiter, async (req, res) => {
  const { userId } = sessionOf(res);
  const outcome = await makeLink(userId, parseInput(ChallengeBodySchema, req.body, 'challenge'));
  switch (outcome.status) {
    case 'noTest':
      throw new HttpError(404, 'Test not found');
    case 'refused':
      throw new HttpError(400, 'Invalid challenge');
  }
  res.json({ id: outcome.id });
});

challengesRouter.get('/challenges', readLimiter, async (_req, res) => {
  const { userId } = sessionOf(res);
  res.json(await listChallenges(userId));
});

challengesRouter.get('/challenges/:id', readLimiter, async (req, res) => {
  const viewerId = res.locals.session?.userId ?? null;
  const parsed = ChallengeParamsSchema.safeParse(req.params);
  const challenge = parsed.success ? await getChallenge(viewerId, parsed.data.id) : null;
  if (!challenge) throw new HttpError(404, 'Challenge not found');
  res.json(challenge);
});

challengesRouter.put('/challenges/:id/seen', accountLimiter, async (req, res) => {
  const { userId } = sessionOf(res);
  const { id } = parseInput(ChallengeParamsSchema, req.params, 'challenge');
  if (!(await markSeen(userId, id))) throw new HttpError(404, 'Challenge not found');
  res.status(204).end();
});
