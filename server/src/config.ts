import dotenv from 'dotenv';
dotenv.config({ quiet: true });

/** Whether the production guards apply. Railpack sets `NODE_ENV=production` at run time. */
const production = process.env.NODE_ENV === 'production';

/**
 * Parse a whole-number environment value of at least 1.
 * @param value - The variable's raw value
 * @param fallback - What to use when it is unset, blank, or malformed
 * @returns The parsed number, or the fallback
 */
function parseIntEnv(value: string | undefined, fallback: number): number {
  const parsed = value?.trim() ? Number(value) : NaN;
  return Number.isInteger(parsed) && parsed >= 1 ? parsed : fallback;
}

/**
 * Read a variable production can't run without.
 * @param name - The variable's name
 * @param localDefault - What to use outside production when it's unset
 * @returns Its trimmed value, or the local default. A production start missing it exits 1 rather than run on a local
 *   default
 */
function required(name: string, localDefault: string): string {
  const value = process.env[name]?.trim();
  if (value) return value;
  if (!production) return localDefault;
  // One line, as `fail` in index.ts logs, rather than an uncaught throw's stack trace.
  console.error(`Failed to start Typurr API: ${name} is required in production`);
  process.exit(1);
}

/** Typed, readonly configuration loaded from environment variables at startup, with a working local default for each. */
export const config = {
  production,
  port: parseIntEnv(process.env.PORT, 3001),
  databaseUrl: required('DATABASE_URL', 'postgresql://localhost:5432/typurr'),
  allowedOrigins: required('ALLOWED_ORIGINS', 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0),
  /** Empty turns sign in off, and its route answers 404. */
  googleClientId: required('GOOGLE_CLIENT_ID', ''),
  sessionDays: parseIntEnv(process.env.SESSION_DAYS, 180),
  writeRateLimitPerHour: parseIntEnv(process.env.WRITE_RATE_LIMIT_PER_HOUR, 1000),
  signInRateLimitPerHour: parseIntEnv(process.env.SIGN_IN_RATE_LIMIT_PER_HOUR, 100),
  readRateLimitPerHour: parseIntEnv(process.env.READ_RATE_LIMIT_PER_HOUR, 1000),
} as const;
