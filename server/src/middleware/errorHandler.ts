import { describeError } from '../lib/describeError';
import { describeWithStack } from '../lib/describeWithStack';

import type { NextFunction, Request, Response } from 'express';

export function errorHandler(thrown: unknown, _req: Request, res: Response, _next: NextFunction): void {
  const err = thrown instanceof Error ? thrown : new Error(describeError(thrown));
  const raw = ('status' in err ? err.status : undefined) ?? ('statusCode' in err ? err.statusCode : undefined);
  const status = typeof raw === 'number' && Number.isInteger(raw) && raw >= 400 && raw <= 599 ? raw : 500;
  const isPublic = 'isPublic' in err && err.isPublic === true;
  const type = 'type' in err && typeof err.type === 'string' ? err.type : err.name;

  if (isPublic && status >= 500) {
    console.error(`${status} ${type}: ${err.message} (${describeError(err.cause)})`);
  } else if (status >= 500) {
    console.error(`${status} ${type}: ${describeWithStack(thrown)}`);
  } else if (!isPublic) {
    console.warn(`${status} ${type}`);
  }

  let message: string;
  if (isPublic) {
    message = err.message;
  } else if (status === 413) {
    message = 'Request too large';
  } else {
    message = status < 500 ? 'Bad request' : 'Something went wrong. Try again.';
  }
  res.status(status).json({ error: message });
}
