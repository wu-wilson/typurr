import { AsyncLocalStorage } from 'node:async_hooks';
import { Pool, types } from 'pg';

import { config } from '../config';

import { describeError } from '../lib/describeError';
import { HttpError } from '../lib/httpError';

import type { PoolClient, QueryResult, QueryResultRow } from 'pg';

types.setTypeParser(types.builtins.INT8, Number);
types.setTypeParser(types.builtins.NUMERIC, Number);
types.setTypeParser(types.builtins.DATE, (value) => value);

const pool = new Pool({
  connectionString: config.databaseUrl,
  max: 10,
  connectionTimeoutMillis: 5000,
  allowExitOnIdle: true,
  query_timeout: 15000,
  options: '-c timezone=UTC -c statement_timeout=10000 -c idle_in_transaction_session_timeout=10000',
});

pool.on('error', (err) => {
  console.error(`Unexpected database pool error: ${describeError(err)}`);
});

function surviveLostConnection(client: PoolClient): void {
  client.on('error', () => undefined);
}

pool.on('connect', surviveLostConnection);

const current = new AsyncLocalStorage<PoolClient>();

const CONNECTION_ERROR_CODES = new Set([
  'ECONNREFUSED', 'ECONNRESET', 'ETIMEDOUT', 'ENOTFOUND', 'EHOSTUNREACH', 'ENETUNREACH', 'EAI_AGAIN', 'EPIPE',
  '08000', '08001', '08003', '08004', '08006', '08007', '08P01',
  '57P01', '57P02', '57P03',
]);

const QUERY_CANCELED = '57014';

export const FOREIGN_KEY_VIOLATION = '23503';

export class DatabaseUnavailableError extends HttpError {
  constructor(cause: unknown) {
    super(503, 'Service temporarily unavailable', { cause });
    this.name = 'DatabaseUnavailableError';
  }
}

export function sqlState(err: unknown): string | undefined {
  return typeof err === 'object' && err !== null && 'code' in err && typeof err.code === 'string' ? err.code : undefined;
}

function isConnectionError(err: unknown): boolean {
  if (typeof err !== 'object' || err === null) return false;
  const code = sqlState(err);
  if (code !== undefined && CONNECTION_ERROR_CODES.has(code)) return true;
  if ('severity' in err && (err.severity === 'FATAL' || err.severity === 'PANIC')) return true;
  return (
    'message' in err &&
    typeof err.message === 'string' &&
    /Connection terminated|not queryable|timeout expired|timeout exceeded when trying to connect|Query read timeout/.test(err.message)
  );
}

function isUnavailable(err: unknown): boolean {
  return isConnectionError(err) || sqlState(err) === QUERY_CANCELED;
}

export async function probeDb(): Promise<void> {
  try {
    await pool.query('SELECT 1');
    console.log('Connected to Postgres');
  } catch (err) {
    console.warn(`Postgres not reachable, so the API answers 503 until it recovers: ${describeError(err)}`);
  }
}

export async function query<R extends QueryResultRow = QueryResultRow>(text: string, params: unknown[]): Promise<QueryResult<R>> {
  try {
    return await (current.getStore() ?? pool).query<R>(text, params);
  } catch (err) {
    throw isUnavailable(err) ? new DatabaseUnavailableError(err) : err;
  }
}

async function runInTransaction<T>(begin: string, work: () => Promise<T>): Promise<T> {
  let client: PoolClient;
  try {
    client = await pool.connect();
  } catch (err) {
    throw isUnavailable(err) ? new DatabaseUnavailableError(err) : err;
  }
  let broken = false;
  try {
    await client.query(begin);
    const result = await current.run(client, work);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    broken = isConnectionError(err instanceof DatabaseUnavailableError ? err.cause : err);
    if (!broken) {
      await client.query('ROLLBACK').catch(() => {
        broken = true;
      });
    }
    throw isUnavailable(err) ? new DatabaseUnavailableError(err) : err;
  } finally {
    client.release(broken);
  }
}

export async function transaction<T>(work: () => Promise<T>): Promise<T> {
  return runInTransaction('BEGIN', work);
}

export async function snapshot<T>(read: () => Promise<T>): Promise<T> {
  return runInTransaction('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY', read);
}
