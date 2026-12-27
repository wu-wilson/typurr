import { config } from '../config';

import type { NextFunction, Request, Response } from 'express';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

export function checkOrigin(req: Request, res: Response, next: NextFunction): void {
  if (SAFE_METHODS.has(req.method)) {
    next();
    return;
  }
  const origin = req.get('origin');
  if (origin !== undefined && config.allowedOrigins.includes(origin) && req.is('application/json')) {
    next();
    return;
  }
  res.status(403).json({ error: 'Forbidden' });
}
