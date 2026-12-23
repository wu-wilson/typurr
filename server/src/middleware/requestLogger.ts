import type { NextFunction, Request, Response } from 'express';

/**
 * Log one line per request (method, path, status, duration and any account), never queries, bodies, or headers.
 * @param req - The incoming request
 * @param res - The response, logged when it closes, with `closed early` for its status when the connection closed before
 *   the answer, and the account's id when its session loaded
 * @param next - Passes control to the next middleware
 */
export function requestLogger(req: Request, res: Response, next: NextFunction): void {
  const started = Date.now();
  // Read the path now: a mounted router strips its prefix from `req.url` while it dispatches.
  const { method, path } = req;
  // `close` rather than `finish`, which never fires when the client leaves before the answer, though the request may
  // still change the account.
  res.on('close', () => {
    const status = res.writableFinished ? res.statusCode : 'closed early';
    const { session } = res.locals;
    console.log(`${method} ${path} ${status} ${Date.now() - started}ms${session ? ` account ${session.userId}` : ''}`);
  });
  next();
}
