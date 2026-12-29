import { ipKeyGenerator, MemoryStore, rateLimit } from 'express-rate-limit';

import { config } from '../config';

import { HttpError } from '../lib/httpError';

import type { NextFunction, Request, Response } from 'express';
import type { RateLimitRequestHandler } from 'express-rate-limit';

const HOUR_MS = 60 * 60 * 1000;
const IPV6_SUBNET = 56;
const RAILWAY_VISITOR_IP_HEADER = 'x-real-ip';

function visitorIp(req: Request): string {
  return `ip:${ipKeyGenerator(req.get(RAILWAY_VISITOR_IP_HEADER) ?? req.ip ?? '', IPV6_SUBNET)}`;
}

function accountOrIp(req: Request, res: Response): string {
  const session = res.locals.session;
  return session ? `user:${session.userId}` : visitorIp(req);
}

function hourlyBucket(
  limit: number,
  keyGenerator: (req: Request, res: Response) => string,
  store?: MemoryStore,
): RateLimitRequestHandler {
  return rateLimit({
    windowMs: HOUR_MS,
    limit,
    keyGenerator,
    store,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_req, _res, next) => next(new HttpError(429, 'Too many requests. Try again later.')),
  });
}

export const testsLimiter = hourlyBucket(config.writeRateLimitPerHour, accountOrIp);
export const boxesLimiter = hourlyBucket(config.writeRateLimitPerHour, accountOrIp);
export const settingsLimiter = hourlyBucket(config.writeRateLimitPerHour, accountOrIp);
export const accountLimiter = hourlyBucket(config.writeRateLimitPerHour, accountOrIp);
export const signInLimiter = hourlyBucket(config.signInRateLimitPerHour, visitorIp);
export const readLimiter = hourlyBucket(config.readRateLimitPerHour, accountOrIp);

const exportStore = new MemoryStore();
const countExport = hourlyBucket(config.exportRateLimitPerHour, accountOrIp, exportStore);

export function exportLimiter(req: Request, res: Response, next: NextFunction): void {
  res.once('finish', () => {
    if (res.statusCode >= 400) void exportStore.decrement(accountOrIp(req, res));
  });
  void countExport(req, res, next);
}
