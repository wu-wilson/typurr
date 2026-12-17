import { Router } from 'express';

import { readLimiter } from '../middleware/rateLimiter';
import { sessionOf } from '../middleware/session';
import { StatsQuerySchema } from '../schemas/statsQuery';
import { getStats } from '../services/stats';

import { formatIssues } from '../lib/formatIssues';

/** Stats route: `GET /api/stats?mode&length&punctuation&numbers&range` answers one combination's stats over a range. */
export const statsRouter = Router();

statsRouter.get('/stats', readLimiter, async (req, res) => {
  const { userId } = sessionOf(res);
  const parsed = StatsQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    console.warn(`Invalid stats query: ${formatIssues(parsed.error.issues)}`);
    res.status(400).json({ error: 'Invalid stats query' });
    return;
  }
  res.json(await getStats(userId, parsed.data));
});
