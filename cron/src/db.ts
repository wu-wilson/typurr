import { Pool } from 'pg';

import { config } from './config';

import { describeError } from './lib/describeError';

const pool = new Pool({
  connectionString: config.databaseUrl,
  max: 1,
  connectionTimeoutMillis: 5000,
  query_timeout: 45000,
  options: '-c timezone=UTC -c statement_timeout=30000',
});

pool.on('error', (err) => {
  console.error(`Unexpected database pool error: ${describeError(err)}`);
});

export async function deleteExpiredSessions(): Promise<number> {
  const result = await pool.query('DELETE FROM sessions WHERE expires_at <= now()');
  return result.rowCount ?? 0;
}

export async function closePool(): Promise<void> {
  await pool.end();
}
