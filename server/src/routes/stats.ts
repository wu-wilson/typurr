import { Router } from 'express';

import { readLimiter } from '../middleware/rateLimiter';
import { sessionOf } from '../middleware/session';
import { StatsQuerySchema } from '../schemas/statsQuery';
import { getStats } from '../services/stats';

import { parseInput } from '../lib/parseInput';

export const statsRouter = Router();

statsRouter.get('/stats', readLimiter, async (req, res) => {
  const { userId } = sessionOf(res);
  res.json(await getStats(userId, parseInput(StatsQuerySchema, req.query, 'stats query')));
});
