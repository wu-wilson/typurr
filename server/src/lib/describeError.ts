export function describeError(err: unknown): string {
  if (!(err instanceof Error)) return String(err);
  const code = 'code' in err && typeof err.code === 'string' ? err.code : undefined;
  const attempts = 'errors' in err && Array.isArray(err.errors) ? err.errors : [];
  const message = err.message || (attempts[0] instanceof Error ? attempts[0].message : '');
  return [code ?? err.name, message].filter(Boolean).join(': ');
}
