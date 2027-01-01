import { parse, serialize } from 'cookie';

import { config } from '../config';

import type { Request } from 'express';

const PREFIX = config.production ? '__Host-' : '';

export function readCookie(req: Request, name: string): string | undefined {
  return parse(req.get('cookie') ?? '')[PREFIX + name];
}

export function serializeCookie(name: string, value: string | null, maxAge: number): string {
  return serialize(PREFIX + name, value ?? '', {
    httpOnly: true,
    secure: config.production,
    sameSite: 'lax',
    path: '/',
    maxAge: value === null ? 0 : maxAge,
  });
}
