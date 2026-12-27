export function describeError(err: unknown): string {
  if (!(err instanceof Error)) return String(err);
  const code = 'code' in err && typeof err.code === 'string' ? err.code : undefined;
  const connectionAttempts = 'errors' in err && Array.isArray(err.errors) ? err.errors : [];
  const message = err.message || (connectionAttempts[0] instanceof Error ? connectionAttempts[0].message : '');
  return [code ?? err.name, message].filter(Boolean).join(': ');
}
