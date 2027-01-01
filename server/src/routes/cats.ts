import { Router } from 'express';

import { readLimiter } from '../middleware/rateLimiter';
import { sessionOf } from '../middleware/session';
import { CatParamsSchema } from '../schemas/catParams';
import { getCatPage } from '../services/cats';

import { HttpError } from '../lib/httpError';

export const catsRouter = Router();

catsRouter.get('/cats/:id', readLimiter, async (req, res) => {
  const { userId } = sessionOf(res);
  const parsed = CatParamsSchema.safeParse(req.params);
  const page = parsed.success ? await getCatPage(userId, parsed.data.id) : null;
  if (!page) throw new HttpError(404, 'Cat not found');
  res.json(page);
});
