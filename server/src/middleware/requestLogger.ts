import type { NextFunction, Request, Response } from 'express';

export function requestLogger(req: Request, res: Response, next: NextFunction): void {
  const started = Date.now();
  const { method, path: fullPath } = req;
  res.on('close', () => {
    const status = res.writableFinished ? res.statusCode : 'closed early';
    const { session } = res.locals;
    console.log(`${method} ${fullPath} ${status} ${Date.now() - started}ms${session ? ` account ${session.userId}` : ''}`);
  });
  next();
}
