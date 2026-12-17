import type { NextFunction, Request, Response } from 'express';

/**
 * Send the same three headers the client's `serve.json` sends on every file: no sniffing, a trimmed referrer, and no framing.
 * @param _req - Express request (unused)
 * @param res - The response, given the headers
 * @param next - Passes control to the next middleware
 */
export function securityHeaders(_req: Request, res: Response, next: NextFunction): void {
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Content-Security-Policy': "frame-ancestors 'none'",
  });
  next();
}
