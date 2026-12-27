import { ipKeyGenerator, rateLimit } from 'express-rate-limit';

import { config } from '../config';

import { HttpError } from '../lib/httpError';

import type { Request, Response } from 'express';
import type { RateLimitRequestHandler } from 'express-rate-limit';

const HOUR_MS = 60 * 60 * 1000;

const IPV6_SUBNET = 56;

function visitorIp(req: Request): string {
  return `ip:${ipKeyGenerator(req.get('x-real-ip') ?? req.ip ?? '', IPV6_SUBNET)}`;
}

function accountOrIp(req: Request, res: Response): string {
  const session = res.locals.session;
  return session ? `user:${session.userId}` : visitorIp(req);
}

function bucket(limit: number, byIp = false): RateLimitRequestHandler {
  return rateLimit({
    windowMs: HOUR_MS,
    limit,
    keyGenerator: byIp ? visitorIp : accountOrIp,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_req, _res, next) => next(new HttpError(429, 'Too many requests. Try again later.')),
  });
}

export const testsLimiter = bucket(config.writeRateLimitPerHour);

export const boxesLimiter = bucket(config.writeRateLimitPerHour);

export const settingsLimiter = bucket(config.writeRateLimitPerHour);

export const accountLimiter = bucket(config.writeRateLimitPerHour);

export const signInLimiter = bucket(config.signInRateLimitPerHour, true);

export const readLimiter = bucket(config.readRateLimitPerHour);
