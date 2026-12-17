import { Router } from 'express';

import { boxesLimiter } from '../middleware/rateLimiter';
import { sessionOf } from '../middleware/session';
import { OpenBoxBodySchema } from '../schemas/openBoxBody';
import { openBox } from '../services/boxes';

import { formatIssues } from '../lib/formatIssues';

/** Boxes route: `POST /api/boxes` opens a starter or shop box under an idempotency key. */
export const boxesRouter = Router();

boxesRouter.post('/boxes', boxesLimiter, async (req, res) => {
  const { userId } = sessionOf(res);
  const parsed = OpenBoxBodySchema.safeParse(req.body);
  if (!parsed.success) {
    console.warn(`Invalid box: ${formatIssues(parsed.error.issues)}`);
    res.status(400).json({ error: 'Invalid box' });
    return;
  }
  const outcome = await openBox(userId, parsed.data.requestId, parsed.data.kind);
  switch (outcome.status) {
    case 'opened':
      res.json({ cat: outcome.cat, kibble: outcome.kibble, worn: outcome.worn });
      return;
    case 'short':
      res.status(409).json({ error: 'Not enough kibble', kibble: outcome.kibble });
      return;
    case 'noStarter':
      res.status(409).json({ error: 'No starter box is left' });
      return;
    case 'allMet':
      res.status(409).json({ error: 'Every cat is already unlocked' });
      return;
  }
});
