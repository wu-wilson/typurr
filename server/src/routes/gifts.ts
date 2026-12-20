import { Router } from 'express';

import { accountLimiter } from '../middleware/rateLimiter';
import { sessionOf } from '../middleware/session';
import { GiftParamsSchema } from '../schemas/giftParams';
import { claimGift } from '../services/gifts';

import { formatIssues } from '../lib/formatIssues';

/** Gifts route: `POST /api/gifts/:id/claim` claims a gift of kibble and answers it with the balance after. */
export const giftsRouter = Router();

giftsRouter.post('/gifts/:id/claim', accountLimiter, async (req, res) => {
  const { userId } = sessionOf(res);
  const parsed = GiftParamsSchema.safeParse(req.params);
  if (!parsed.success) {
    console.warn(`Invalid gift: ${formatIssues(parsed.error.issues)}`);
    res.status(400).json({ error: 'Invalid gift' });
    return;
  }
  const claim = await claimGift(userId, parsed.data.id);
  if (!claim) {
    res.status(404).json({ error: 'Gift not found' });
    return;
  }
  res.json(claim);
});
