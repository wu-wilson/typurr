import { Pool } from 'pg';

import { config } from './config';

import { describeError } from './lib/describeError';

/** The one connection pool, with `max: 1` since the cron is a short one-shot run. */
const pool = new Pool({
  connectionString: config.databaseUrl,
  max: 1,
  connectionTimeoutMillis: 5000,
  // The statement timeout ends a slow delete on the server, and the longer client-side query timeout ends one a silent
  // Postgres never answers, so a stalled database can't hang the run.
  query_timeout: 45000,
  options: '-c timezone=UTC -c statement_timeout=30000',
});

pool.on('error', (err) => {
  console.error(`Unexpected database pool error: ${describeError(err)}`);
});

/**
 * Delete every session past its `expires_at`, which no request can use.
 * @returns The count of sessions deleted (`0` when none had expired)
 */
export async function deleteExpiredSessions(): Promise<number> {
  const result = await pool.query('DELETE FROM sessions WHERE expires_at <= now()');
  return result.rowCount ?? 0;
}

/**
 * Close the connection pool at process shutdown.
 * @returns Resolves once the pool has drained
 */
export async function closePool(): Promise<void> {
  await pool.end();
}
