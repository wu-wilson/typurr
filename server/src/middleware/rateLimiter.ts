import { ipKeyGenerator, rateLimit } from 'express-rate-limit';

import { config } from '../config';

import { HttpError } from '../lib/httpError';

import type { Request, Response } from 'express';
import type { RateLimitRequestHandler } from 'express-rate-limit';

/** Each bucket's window. */
const HOUR_MS = 60 * 60 * 1000;

/** A provider hands each IPv6 customer a block of addresses to rotate through, so the whole /56 shares one count. */
const IPV6_SUBNET = 56;

/**
 * Key a request on the visitor's IPv4 address or IPv6 /56.
 * @param req - The request
 * @returns The request's bucket key
 */
function visitorIp(req: Request): string {
  // Railway's edge sets X-Real-IP, replacing any the visitor sends. It also adds its own address to X-Forwarded-For, so
  // `trust proxy` would count everyone behind one edge together. Development has no header, only the socket's IP.
  return `ip:${ipKeyGenerator(req.get('x-real-ip') ?? req.ip ?? '', IPV6_SUBNET)}`;
}

/**
 * Key a request on its account when signed in, else on the visitor's IP.
 * @param req - The request, whose IP keys a guest
 * @param res - The response, whose `locals.session` keys an account
 * @returns The request's bucket key
 */
function accountOrIp(req: Request, res: Response): string {
  const session = res.locals.session;
  return session ? `user:${session.userId}` : visitorIp(req);
}

/**
 * Make an hourly bucket of requests, keyed on the account when signed in, else on the IP.
 * @param limit - The requests allowed an hour
 * @param byIp - Whether to key on the IP alone, even when signed in
 * @returns The limiter middleware
 */
function bucket(limit: number, byIp = false): RateLimitRequestHandler {
  return rateLimit({
    windowMs: HOUR_MS,
    limit,
    keyGenerator: byIp ? visitorIp : accountOrIp,
    standardHeaders: true,
    legacyHeaders: false,
    // Passed on as an error, so the tail handler answers it as JSON and sign in's window lands back instead.
    handler: (_req, _res, next) => next(new HttpError(429, 'Too many requests. Try again later.')),
  });
}

// Writes have separate buckets, so a long run of tests can't block the shop and settings can't use up saving tests.

/** Test saves, `config.writeRateLimitPerHour` an hour. */
export const testsLimiter = bucket(config.writeRateLimitPerHour);

/** Box openings, `config.writeRateLimitPerHour` an hour. */
export const boxesLimiter = bucket(config.writeRateLimitPerHour);

/** Settings patches, `config.writeRateLimitPerHour` an hour. */
export const settingsLimiter = bucket(config.writeRateLimitPerHour);

/** The other account changes (wearing, the profile cat, seats, gifts, sign out and delete), `config.writeRateLimitPerHour` an hour. */
export const accountLimiter = bucket(config.writeRateLimitPerHour);

/** Sign in's start and answer, `config.signInRateLimitPerHour` an hour per IP, sized so a classroom behind one address can sign in. */
export const signInLimiter = bucket(config.signInRateLimitPerHour, true);

/** Every read, `config.readRateLimitPerHour` an hour. */
export const readLimiter = bucket(config.readRateLimitPerHour);
