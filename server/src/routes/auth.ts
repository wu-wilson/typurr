import { parse, serialize } from 'cookie';
import { Router } from 'express';
import { timingSafeEqual } from 'node:crypto';
import { z } from 'zod';

import { config } from '../config';
import { accountLimiter, signInLimiter } from '../middleware/rateLimiter';
import { readSessionToken, setSessionCookie } from '../middleware/session';
import { TimeZoneSchema } from '../schemas/fields';
import { DatabaseUnavailableError } from '../services/db';
import { finishGoogleSignIn, GOOGLE_ERROR_CODE, isGoogleSignInOn, startGoogleSignIn } from '../services/google';
import { createSession, endSession } from '../services/sessions';
import { findOrCreateUser, updateTimeZone } from '../services/users';

import { describeError } from '../lib/describeError';
import { describeWithStack } from '../lib/describeWithStack';
import { HttpError } from '../lib/httpError';

import type { NextFunction, Request, Response } from 'express';

export const signInRouter = Router();
export const authRouter = Router();

const PENDING_COOKIE = config.production ? '__Host-sign-in' : 'sign-in';
const PENDING_SECONDS = 10 * 60;

const LANDING = `${config.allowedOrigins[0]}/signed-in.html`;
const UNFINISHED = `${LANDING}#error`;

const PendingSchema = z.object({ state: z.string(), verifier: z.string(), zone: TimeZoneSchema.nullable() });
type Pending = z.infer<typeof PendingSchema>;

function setPending(res: Response, pending: Pending | null): void {
  const value = pending ? Buffer.from(JSON.stringify(pending)).toString('base64url') : '';
  res.append(
    'Set-Cookie',
    serialize(PENDING_COOKIE, value, {
      httpOnly: true,
      secure: config.production,
      sameSite: 'lax',
      path: '/',
      maxAge: pending ? PENDING_SECONDS : 0,
    }),
  );
}

function readPending(req: Request): Pending | null {
  const value = parse(req.get('cookie') ?? '')[PENDING_COOKIE];
  if (!value) return null;
  try {
    const parsed = PendingSchema.safeParse(JSON.parse(Buffer.from(value, 'base64url').toString()));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

function sameState(answered: string, kept: string): boolean {
  const a = Buffer.from(answered);
  const b = Buffer.from(kept);
  return a.length === b.length && timingSafeEqual(a, b);
}

function landBackKeepingPending(res: Response): void {
  res.redirect(303, UNFINISHED);
}

function landBack(res: Response, sub: string | null): void {
  setPending(res, null);
  res.redirect(303, sub === null ? UNFINISHED : `${LANDING}#ok=${encodeURIComponent(sub)}`);
}

signInRouter.get('/auth/google/start', signInLimiter, async (req, res) => {
  if (!isGoogleSignInOn()) {
    landBack(res, null);
    return;
  }
  const zone = TimeZoneSchema.safeParse(req.query.tz);
  const { url, state, verifier } = await startGoogleSignIn();
  setPending(res, { state, verifier, zone: zone.success ? zone.data : null });
  res.redirect(302, url);
});

signInRouter.get('/auth/google/callback', signInLimiter, async (req, res) => {
  const pending = readPending(req);
  const { code, state, error } = req.query;
  if (!pending || typeof state !== 'string' || !sameState(state, pending.state)) {
    console.warn("Sign in didn't finish: no matching sign in");
    landBackKeepingPending(res);
    return;
  }
  if (typeof code !== 'string') {
    console.warn(`Sign in didn't finish: ${typeof error === 'string' && GOOGLE_ERROR_CODE.test(error) ? error : 'no code'}`);
    landBack(res, null);
    return;
  }
  const profile = await finishGoogleSignIn(code, pending.verifier);
  if (!profile) {
    landBack(res, null);
    return;
  }
  const userId = await findOrCreateUser(profile);
  if (pending.zone !== null) await updateTimeZone(userId, pending.zone);
  const token = await createSession(userId);
  const carried = readSessionToken(req);
  if (carried !== null) await endSession(carried);
  setSessionCookie(res, token);
  console.log(`Signed in: account ${userId}`);
  landBack(res, profile.sub);
});

function landBackOnFailure(err: unknown, _req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof HttpError && err.status === 429) console.warn(`Sign in didn't finish: ${err.message}`);
  else console.error(`Sign in failed: ${err instanceof DatabaseUnavailableError ? describeError(err.cause) : describeWithStack(err)}`);
  landBack(res, null);
}

signInRouter.use('/auth/google', landBackOnFailure);

authRouter.post('/auth/sign-out', accountLimiter, async (req, res) => {
  const token = readSessionToken(req);
  if (token !== null) await endSession(token);
  setSessionCookie(res, null);
  res.status(204).end();
});
