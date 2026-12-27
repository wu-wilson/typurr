import { Router } from 'express';

import { readLimiter } from '../middleware/rateLimiter';
import { sessionOf } from '../middleware/session';
import { getShop } from '../services/shop';

export const shopRouter = Router();

shopRouter.get('/shop', readLimiter, async (_req, res) => {
  const { userId } = sessionOf(res);
  res.json(await getShop(userId));
});
