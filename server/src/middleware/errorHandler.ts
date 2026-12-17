import { describeError } from '../lib/describeError';

import type { NextFunction, Request, Response } from 'express';

/**
 * The tail error handler, which sends an error's message only when it's marked `isPublic`.
 * @param thrown - Whatever was thrown. It answers 500 unless it's an Error whose integer `status` (else `statusCode`)
 *   from 400 to 599 sets the code, so body-parser's 400 for bad JSON and 413 for a body over the cap pass through
 * @param _req - Express request (unused but required by the 4-arg signature)
 * @param res - Express response, written with the resolved status and `{ error }` body
 * @param _next - Express next (unused but required by the 4-arg signature)
 */
export function errorHandler(thrown: unknown, _req: Request, res: Response, _next: NextFunction): void {
  // Express passes on any thrown value. One that isn't an Error has no status, and no stack worth logging.
  const err = thrown instanceof Error ? thrown : Object.assign(new Error(describeError(thrown)), { stack: undefined });
  const raw = ('status' in err ? err.status : undefined) ?? ('statusCode' in err ? err.statusCode : undefined);
  const status = typeof raw === 'number' && Number.isInteger(raw) && raw >= 400 && raw <= 599 ? raw : 500;
  const isPublic = 'isPublic' in err && err.isPublic === true;
  const type = 'type' in err && typeof err.type === 'string' ? err.type : err.name;

  // Never the error object: body-parser puts the raw body on its errors, and a sign in's body holds a Google token. Its
  // messages can quote the body too, so a refused request logs only its type. A public 4xx is a refusal the request's
  // own line already shows, and a public 5xx logs its cause rather than a stack.
  if (isPublic && status >= 500) {
    const cause = err.cause === undefined ? '' : ` (${describeError(err.cause)})`;
    console.error(`${status} ${type}: ${err.message}${cause}`);
  } else if (status >= 500) {
    console.error(`${status} ${type}: ${err.stack ?? err.message}`);
  } else if (!isPublic) {
    console.warn(`${status} ${type}`);
  }

  let message: string;
  if (isPublic && err.message) {
    message = err.message;
  } else if (status === 413) {
    message = 'Request too large';
  } else {
    message = status < 500 ? 'Bad request' : 'Something went wrong. Try again.';
  }
  res.status(status).json({ error: message });
}
