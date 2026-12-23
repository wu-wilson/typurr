import { parse, serialize } from 'cookie';
import { Router } from 'express';
import { timingSafeEqual } from 'node:crypto';
import { z } from 'zod';

import { config } from '../config';
import { accountLimiter, signInLimiter } from '../middleware/rateLimiter';
import { readSessionToken, setSessionCookie } from '../middleware/session';
import { TimeZoneSchema } from '../schemas/fields';
import { DatabaseUnavailableError } from '../services/db';
import { finishGoogleSignIn, GOOGLE_ERROR, isGoogleSignInOn, startGoogleSignIn } from '../services/google';
import { createSession, endSession } from '../services/sessions';
import { findOrCreateUser, updateTimeZone } from '../services/users';

import { describeError } from '../lib/describeError';
import { HttpError } from '../lib/httpError';

import type { NextFunction, Request, Response } from 'express';

/** Sign in's window: `GET /api/auth/google/start` and `/callback`, which read their cookies themselves and land back on any failure. */
export const signInRouter = Router();

/** Auth route: `POST /api/auth/sign-out`. */
export const authRouter = Router();

/** The cookie keeping a sign in on its way while Google's page is open. `__Host-` in production, as the session's. */
const PENDING_COOKIE = config.production ? '__Host-sign-in' : 'sign-in';

/** How long (s) a sign in may stay on Google's page. */
const PENDING_SECONDS = 10 * 60;

/** The app's page sign in's window lands back on, which tells the app how it went and closes. */
const LANDING = `${config.allowedOrigins[0]}/signed-in.html`;

/** Where it lands when the sign in didn't finish. */
const UNFINISHED = `${LANDING}#error`;

/** A sign in on its way, as its cookie keeps it: the state and PKCE verifier Google's answer is checked against, and the device's zone. */
const PendingSchema = z.object({ state: z.string(), verifier: z.string(), zone: TimeZoneSchema.nullable() });

type Pending = z.infer<typeof PendingSchema>;

/**
 * Keep a sign in on its way in its cookie, or clear it, alongside any cookie the response already sets.
 * @param res - The response
 * @param pending - The sign in, or `null` to clear the cookie
 */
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

/**
 * Read the sign in on its way from its cookie.
 * @param req - The request Google's answer arrived on
 * @returns The sign in, or `null` when there's no cookie or it can't be read
 */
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

/**
 * Tell whether Google's answer carries the state its sign in started with, in constant time.
 * @param answered - The state in Google's answer
 * @param kept - The state kept in the cookie
 * @returns True when they match
 */
function sameState(answered: string, kept: string): boolean {
  const a = Buffer.from(answered);
  const b = Buffer.from(kept);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * Send sign in's window back to the app, its sign in cleared, naming the account it signed in.
 * @param res - The response, sent the redirect
 * @param sub - The account's Google id, which the app's tabs compare with their own, or `null` when it didn't finish.
 *   It rides in the fragment, which never reaches a server
 */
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
    // A window left open when a newer sign in started can still answer, so the newer one's cookie stays for its own.
    console.warn("Sign in didn't finish: no matching sign in");
    res.redirect(303, UNFINISHED);
    return;
  }
  if (typeof code !== 'string') {
    // Google's own refusal, as when the player cancels on its page, comes back with no code and its error code, the one
    // part of the query that reaches the logs.
    console.warn(`Sign in didn't finish: ${typeof error === 'string' && GOOGLE_ERROR.test(error) ? error : 'no code'}`);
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
  // A new token every time, and the session the request carried ends, so signing in as someone else signs the first
  // account out and a held sign out never ends this one.
  const carried = readSessionToken(req);
  if (carried !== null) await endSession(carried);
  setSessionCookie(res, token);
  console.log(`Signed in: account ${userId}`);
  landBack(res, profile.sub);
});

/**
 * Land sign in's window back unfinished on any failure on its way, since the window has no page to show an error on.
 * @param err - The failure: the rate limit's refusal, logged as a warning, or any other, logged as an error, with the
 *   database out of reach logged by its cause
 * @param _req - Express request (unused but required by the 4-arg signature)
 * @param res - The response, sent the redirect
 * @param _next - Express next (unused but required by the 4-arg signature)
 */
function landBackOnFailure(err: unknown, _req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof HttpError && err.status === 429) console.warn(`Sign in didn't finish: ${err.message}`);
  else console.error(`Sign in failed: ${describeError(err instanceof DatabaseUnavailableError ? err.cause : err)}`);
  landBack(res, null);
}

signInRouter.use('/auth/google', landBackOnFailure);

authRouter.post('/auth/sign-out', accountLimiter, async (req, res) => {
  const token = readSessionToken(req);
  if (token !== null) await endSession(token);
  setSessionCookie(res, null);
  res.status(204).end();
});
