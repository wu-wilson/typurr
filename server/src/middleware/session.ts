import { parse, serialize } from 'cookie';

import { config } from '../config';
import { findSession } from '../services/sessions';

import { HttpError } from '../lib/httpError';

import type { NextFunction, Request, Response } from 'express';

/** The signed in account behind a request. */
interface Session {
  userId: number;
}

declare global {
  namespace Express {
    interface Locals {
      /** Set by `loadSession` when the cookie names a live session. */
      session?: Session;
    }
  }
}

/** `__Host-` keeps the cookie on api.typurr.dev alone. Development's is plain, since Safari drops Secure ones on localhost. */
const COOKIE_NAME = config.production ? '__Host-session' : 'session';

/** A session token: 32 random bytes in base64url. */
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

/**
 * Read the session token from the request's cookie.
 * @param req - The request
 * @returns The token, or `null` when there's no cookie or its value can't be a token
 */
export function readSessionToken(req: Request): string | null {
  const token = parse(req.get('cookie') ?? '')[COOKIE_NAME];
  return token !== undefined && TOKEN_PATTERN.test(token) ? token : null;
}

/**
 * Set the session cookie, replacing any `Set-Cookie` the response already had.
 * @param res - The response
 * @param token - The token to send, with a fresh `Max-Age`, or `null` to clear the cookie
 */
export function setSessionCookie(res: Response, token: string | null): void {
  res.setHeader(
    'Set-Cookie',
    serialize(COOKIE_NAME, token ?? '', {
      httpOnly: true,
      secure: config.production,
      sameSite: 'lax',
      path: '/',
      maxAge: token === null ? 0 : config.sessionDays * 24 * 60 * 60,
    }),
  );
}

/**
 * Load the session the cookie names into `res.locals.session`, and send the cookie again when the session slid.
 * @param req - The request
 * @param res - The response
 * @param next - Called once the session is loaded, or when there's none
 * @returns Resolves once `next` is called, and rejects with a 503 when the database is unavailable
 */
export async function loadSession(req: Request, res: Response, next: NextFunction): Promise<void> {
  const token = readSessionToken(req);
  const found = token === null ? null : await findSession(token);
  if (token !== null && found !== null) {
    res.locals.session = { userId: found.userId };
    if (found.slid) setSessionCookie(res, token);
  }
  next();
}

/**
 * The signed in account behind a request.
 * @param res - The response, after `loadSession`
 * @returns The session, or a thrown public 401 when there's none, which the tail handler sends
 */
export function sessionOf(res: Response): Session {
  const session = res.locals.session;
  if (!session) throw new HttpError(401, 'Not signed in');
  return session;
}
