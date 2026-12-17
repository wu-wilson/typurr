import { config } from '../config';

import type { NextFunction, Request, Response } from 'express';

/** Methods that change nothing, which the check lets through. */
const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Refuse a state changing request unless it comes from an allowed `Origin` with a JSON body.
 * @param req - The request, refused when its Origin is missing or `null`
 * @param res - Express response, sent a 403 when the check fails
 * @param next - Called when the request may go on
 */
export function checkOrigin(req: Request, res: Response, next: NextFunction): void {
  if (SAFE_METHODS.has(req.method)) {
    next();
    return;
  }
  // CORS only hides a response from a foreign page, and a JSON body forces a preflight, so together they keep other
  // sites from acting on a session.
  const origin = req.get('origin');
  if (origin !== undefined && config.allowedOrigins.includes(origin) && req.is('application/json')) {
    next();
    return;
  }
  res.status(403).json({ error: 'Forbidden' });
}
