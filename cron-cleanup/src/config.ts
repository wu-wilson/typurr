import dotenv from 'dotenv';
dotenv.config({ quiet: true });

/** The local database the packages fall back to, so a fresh clone runs with no env file. */
const LOCAL_DATABASE_URL = 'postgresql://localhost:5432/typurr';

/**
 * Read `DATABASE_URL`, which production can't run without.
 * @returns The trimmed URL, or the local database outside production. A production run missing it exits 1 rather than
 *   reach for localhost
 */
function databaseUrl(): string {
  const url = process.env.DATABASE_URL?.trim();
  if (url) return url;
  if (process.env.NODE_ENV !== 'production') return LOCAL_DATABASE_URL;
  // One line, like a failed cleanup's, rather than an uncaught throw's stack trace.
  console.error('Cleanup failed: DATABASE_URL is required in production');
  process.exit(1);
}

/** Typed, readonly configuration loaded from environment variables at startup. */
export const config = {
  databaseUrl: databaseUrl(),
} as const;
