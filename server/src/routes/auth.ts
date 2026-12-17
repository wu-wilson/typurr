import { Router } from 'express';

import { config } from '../config';
import { accountLimiter, signInLimiter } from '../middleware/rateLimiter';
import { readSessionToken, setSessionCookie } from '../middleware/session';
import { SignInBodySchema } from '../schemas/signInBody';
import { verifyGoogleCredential } from '../services/google';
import { getMe } from '../services/me';
import { createSession, endSession } from '../services/sessions';
import { findOrCreateUser, updateTimeZone } from '../services/users';

import { formatIssues } from '../lib/formatIssues';

import type { NextFunction, Request, Response } from 'express';

/** Auth routes: `POST /api/auth/google` signs in with a Google ID token, and `POST /api/auth/sign-out` ends the session. */
export const authRouter = Router();

/**
 * Answer 404 for sign in when no Google client id is configured, so a token is never checked without an audience.
 * @param _req - Express request (unused)
 * @param res - The response, sent the 404
 * @param next - Called when sign in is on
 */
function requireGoogleClient(_req: Request, res: Response, next: NextFunction): void {
  if (!config.googleClientId) {
    res.status(404).json({ error: 'Not found' });
    return;
  }
  next();
}

authRouter.post('/auth/google', requireGoogleClient, signInLimiter, async (req, res) => {
  const parsed = SignInBodySchema.safeParse(req.body);
  if (!parsed.success) {
    console.warn(`Invalid sign in: ${formatIssues(parsed.error.issues)}`);
    res.status(400).json({ error: 'Invalid sign in' });
    return;
  }
  const { credential, timeZone } = parsed.data;

  const profile = await verifyGoogleCredential(credential);
  if (!profile) {
    res.status(401).json({ error: "Sign in didn't work. Try again." });
    return;
  }

  const userId = await findOrCreateUser(profile);
  await updateTimeZone(userId, timeZone);
  // The account loads before any session changes, so a sign in that fails leaves the browser as it was.
  const me = await getMe(userId);
  const token = await createSession(userId);
  // A new token every time, and the session the request carried ends, so signing in as someone else signs the first
  // account out and a held sign out never ends this one.
  const carried = readSessionToken(req);
  if (carried !== null) await endSession(carried);
  setSessionCookie(res, token);
  console.log(`Signed in: account ${userId}`);
  res.json({ me });
});

authRouter.post('/auth/sign-out', accountLimiter, async (req, res) => {
  const token = readSessionToken(req);
  if (token !== null) await endSession(token);
  setSessionCookie(res, null);
  res.status(204).end();
});
