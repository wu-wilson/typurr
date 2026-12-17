import { Router } from 'express';

import { readLimiter } from '../middleware/rateLimiter';
import { sessionOf } from '../middleware/session';
import { CatParamsSchema } from '../schemas/catParams';
import { getCatPage } from '../services/cats';

/** Cats route: `GET /api/cats/:id` answers the tests worn with one met cat, and 404 for any other id. */
export const catsRouter = Router();

catsRouter.get('/cats/:id', readLimiter, async (req, res) => {
  const { userId } = sessionOf(res);
  const parsed = CatParamsSchema.safeParse(req.params);
  const page = parsed.success ? await getCatPage(userId, parsed.data.id) : null;
  if (!page) {
    res.status(404).json({ error: 'Cat not found' });
    return;
  }
  res.json(page);
});
