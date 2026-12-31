import compression from 'compression';
import { Router } from 'express';

import { accountLimiter, exportLimiter } from '../middleware/rateLimiter';
import { sessionOf, setSessionCookie } from '../middleware/session';
import { deleteAccount, exportAccount } from '../services/account';

export const accountRouter = Router();

accountRouter.get('/account/export', exportLimiter, compression(), async (_req, res) => {
  const { userId } = sessionOf(res);
  res.json(await exportAccount(userId));
});

accountRouter.delete('/account', accountLimiter, async (_req, res) => {
  const { userId } = sessionOf(res);
  await deleteAccount(userId);
  setSessionCookie(res, null);
  console.log(`Deleted: account ${userId}`);
  res.status(204).end();
});
