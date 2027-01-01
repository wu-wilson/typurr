import { config } from '../config';

import { HttpError } from '../lib/httpError';

import type { NextFunction, Request, Response } from 'express';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

export function checkOrigin(req: Request, _res: Response, next: NextFunction): void {
  if (SAFE_METHODS.has(req.method)) {
    next();
    return;
  }
  const origin = req.get('origin');
  if (origin !== undefined && config.allowedOrigins.includes(origin) && req.is('application/json')) {
    next();
    return;
  }
  throw new HttpError(403, 'Forbidden');
}
