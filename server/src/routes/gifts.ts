import { Router } from 'express';

import { accountLimiter } from '../middleware/rateLimiter';
import { sessionOf } from '../middleware/session';
import { GiftParamsSchema } from '../schemas/giftParams';
import { claimGift } from '../services/gifts';

import { HttpError } from '../lib/httpError';
import { parseInput } from '../lib/parseInput';

export const giftsRouter = Router();

giftsRouter.post('/gifts/:id/claim', accountLimiter, async (req, res) => {
  const { userId } = sessionOf(res);
  const { id } = parseInput(GiftParamsSchema, req.params, 'gift');
  const claim = await claimGift(userId, id);
  if (!claim) throw new HttpError(404, 'Gift not found');
  res.json(claim);
});
