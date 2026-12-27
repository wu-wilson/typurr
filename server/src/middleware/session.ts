import { parse, serialize } from 'cookie';

import { config } from '../config';
import { findSession } from '../services/sessions';

import { HttpError } from '../lib/httpError';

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

const COOKIE_NAME = config.production ? '__Host-session' : 'session';

const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

export function readSessionToken(req: Request): string | null {
  const token = parse(req.get('cookie') ?? '')[COOKIE_NAME];
  return token !== undefined && TOKEN_PATTERN.test(token) ? token : null;
}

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

export async function loadSession(req: Request, res: Response, next: NextFunction): Promise<void> {
  const token = readSessionToken(req);
  const found = token === null ? null : await findSession(token);
  if (token !== null && found !== null) {
    res.locals.session = { userId: found.userId };
    if (found.slid) setSessionCookie(res, token);
  }
  next();
}

export function sessionOf(res: Response): Session {
  const session = res.locals.session;
  if (!session) throw new HttpError(401, 'Not signed in');
  return session;
}
