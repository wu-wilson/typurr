import { config } from '../config';
import { SubSchema } from '../schemas/fields';
import { findSession } from '../services/sessions';

import { readCookie, serializeCookie } from '../lib/cookies';
import { HttpError } from '../lib/httpError';
import { parseInput } from '../lib/parseInput';

import type { NextFunction, Request, Response } from 'express';

interface Session {
  userId: number;
}

declare global {
  namespace Express {
    interface Locals {
      session?: Session;
    }
  }
}

export const ACCOUNT_HEADER = 'Account-Sub';
const COOKIE_NAME = 'session';
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

export function readSessionToken(req: Request): string | null {
  const token = readCookie(req, COOKIE_NAME);
  return token !== undefined && TOKEN_PATTERN.test(token) ? token : null;
}

export function setSessionCookie(res: Response, token: string | null): void {
  res.setHeader('Set-Cookie', serializeCookie(COOKIE_NAME, token, config.sessionDays * 24 * 60 * 60));
}

export async function loadSession(req: Request, res: Response, next: NextFunction): Promise<void> {
  const sub = parseInput(SubSchema.optional(), req.body?.sub, 'sub');
  const token = readSessionToken(req);
  const found = token === null ? null : await findSession(token, sub);
  if (token !== null && found !== null) {
    res.locals.session = { userId: found.userId };
    res.set(ACCOUNT_HEADER, found.sub);
    if (!found.matches) throw new HttpError(412, 'Signed in to another account');
    if (found.slid) setSessionCookie(res, token);
  }
  next();
}

export function sessionOf(res: Response): Session {
  const session = res.locals.session;
  if (!session) throw new HttpError(401, 'Not signed in');
  return session;
}
