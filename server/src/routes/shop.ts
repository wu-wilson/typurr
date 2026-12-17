import { Router } from 'express';

import { readLimiter } from '../middleware/rateLimiter';
import { sessionOf } from '../middleware/session';
import { getShop } from '../services/shop';

/** Shop route: `GET /api/shop` answers a box's cost, the odds that apply and the cats left. */
export const shopRouter = Router();

shopRouter.get('/shop', readLimiter, async (_req, res) => {
  const { userId } = sessionOf(res);
  res.json(await getShop(userId));
});
