import type { NextFunction, Request, Response } from 'express';

/**
 * Mark an API response `no-store`, since every answer is one account's own data.
 * @param _req - Express request (unused)
 * @param res - The response, given the header
 * @param next - Passes control to the next middleware
 */
export function noStore(_req: Request, res: Response, next: NextFunction): void {
  res.set('Cache-Control', 'no-store');
  next();
}
