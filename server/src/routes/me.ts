import { Router } from 'express';

import { accountLimiter, readLimiter, settingsLimiter } from '../middleware/rateLimiter';
import { sessionOf } from '../middleware/session';
import { CatChoiceBodySchema } from '../schemas/catChoiceBody';
import { SeatsBodySchema } from '../schemas/seatsBody';
import { SettingsPatchBodySchema } from '../schemas/settingsPatchBody';
import { chooseCat, seatCats } from '../services/cats';
import { getMe } from '../services/me';
import { patchSettings } from '../services/settings';

import { formatIssues } from '../lib/formatIssues';

import type { CatChoice } from '../services/cats';
import type { RequestHandler } from 'express';

/** Me routes: `GET /api/me`, and `PUT` for the worn cat, the profile cat, the seats and the settings. */
export const meRouter = Router();

meRouter.get('/me', readLimiter, async (_req, res) => {
  const { userId } = sessionOf(res);
  res.json(await getMe(userId));
});

/**
 * Handle `PUT /api/me/worn` or `PUT /api/me/profile`, which answer 404 for a cat the account hasn't met.
 * @param choice - Which of the two the route changes
 * @returns The route's handler
 */
function chooseRoute(choice: CatChoice): RequestHandler {
  return async (req, res) => {
    const { userId } = sessionOf(res);
    const parsed = CatChoiceBodySchema.safeParse(req.body);
    if (!parsed.success) {
      console.warn(`Invalid cat: ${formatIssues(parsed.error.issues)}`);
      res.status(400).json({ error: 'Invalid cat' });
      return;
    }
    if (!(await chooseCat(userId, parsed.data.catId, choice))) {
      res.status(404).json({ error: 'Cat not found' });
      return;
    }
    res.status(204).end();
  };
}

meRouter.put('/me/worn', accountLimiter, chooseRoute('worn'));
meRouter.put('/me/profile', accountLimiter, chooseRoute('profile'));

meRouter.put('/me/out', accountLimiter, async (req, res) => {
  const { userId } = sessionOf(res);
  const parsed = SeatsBodySchema.safeParse(req.body);
  if (!parsed.success) {
    console.warn(`Invalid seats: ${formatIssues(parsed.error.issues)}`);
    res.status(400).json({ error: 'Invalid seats' });
    return;
  }
  if (!(await seatCats(userId, parsed.data.out))) {
    res.status(404).json({ error: 'Cat not found' });
    return;
  }
  res.status(204).end();
});

meRouter.put('/me/settings', settingsLimiter, async (req, res) => {
  const { userId } = sessionOf(res);
  const parsed = SettingsPatchBodySchema.safeParse(req.body);
  if (!parsed.success) {
    console.warn(`Invalid settings: ${formatIssues(parsed.error.issues)}`);
    res.status(400).json({ error: 'Invalid settings' });
    return;
  }
  await patchSettings(userId, parsed.data.settings);
  res.status(204).end();
});
