/**
 * A short, log-safe description of a thrown value: its code or name, then its message.
 * @param err - Whatever was caught, stringified when it isn't an Error
 * @returns e.g. `ECONNREFUSED: connect ECONNREFUSED 127.0.0.1:5432`, falling back to the first sub-error's message when
 *   the error has none (a refused connection to a host with several addresses is an AggregateError with no message)
 */
export function describeError(err: unknown): string {
  if (!(err instanceof Error)) return String(err);
  const code = 'code' in err && typeof err.code === 'string' ? err.code : undefined;
  const attempts = 'errors' in err && Array.isArray(err.errors) ? err.errors : [];
  const message = err.message || (attempts[0] instanceof Error ? attempts[0].message : '');
  return [code ?? err.name, message].filter(Boolean).join(': ');
}
