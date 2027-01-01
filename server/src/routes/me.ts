import { Router } from 'express';

import { accountLimiter, readLimiter, settingsLimiter } from '../middleware/rateLimiter';
import { sessionOf } from '../middleware/session';
import { CatChoiceBodySchema } from '../schemas/catChoiceBody';
import { ChallengeNameBodySchema } from '../schemas/challengeNameBody';
import { SeatsBodySchema } from '../schemas/seatsBody';
import { SettingsPatchBodySchema } from '../schemas/settingsPatchBody';
import { chooseCat, seatCats } from '../services/cats';
import { getMe } from '../services/me';
import { patchSettings } from '../services/settings';
import { chooseName } from '../services/users';

import { HttpError } from '../lib/httpError';
import { parseInput } from '../lib/parseInput';

import type { CatChoice } from '../services/cats';
import type { RequestHandler } from 'express';

export const meRouter = Router();

meRouter.get('/me', readLimiter, async (_req, res) => {
  const { userId } = sessionOf(res);
  res.json(await getMe(userId));
});

function chooseRoute(choice: CatChoice): RequestHandler {
  return async (req, res) => {
    const { userId } = sessionOf(res);
    const { catId } = parseInput(CatChoiceBodySchema, req.body, 'cat');
    if (!(await chooseCat(userId, catId, choice))) throw new HttpError(404, 'Cat not found');
    res.status(204).end();
  };
}

meRouter.put('/me/worn', accountLimiter, chooseRoute('worn'));
meRouter.put('/me/profile', accountLimiter, chooseRoute('profile'));

meRouter.put('/me/out', accountLimiter, async (req, res) => {
  const { userId } = sessionOf(res);
  const { out } = parseInput(SeatsBodySchema, req.body, 'seats');
  if (!(await seatCats(userId, out))) throw new HttpError(404, 'Cat not found');
  res.status(204).end();
});

meRouter.put('/me/challenge-name', accountLimiter, async (req, res) => {
  const { userId } = sessionOf(res);
  const { name } = parseInput(ChallengeNameBodySchema, req.body, 'name');
  await chooseName(userId, name);
  res.status(204).end();
});

meRouter.put('/me/settings', settingsLimiter, async (req, res) => {
  const { userId } = sessionOf(res);
  const { settings } = parseInput(SettingsPatchBodySchema, req.body, 'settings');
  await patchSettings(userId, settings);
  res.status(204).end();
});
