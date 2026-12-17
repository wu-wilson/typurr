import { Router } from 'express';

import { accountLimiter, readLimiter } from '../middleware/rateLimiter';
import { sessionOf, setSessionCookie } from '../middleware/session';
import { deleteAccount, exportAccount } from '../services/account';

/** Account routes: `GET /api/account/export` answers the account as a file, and `DELETE /api/account` deletes it. */
export const accountRouter = Router();

accountRouter.get('/account/export', readLimiter, async (_req, res) => {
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
