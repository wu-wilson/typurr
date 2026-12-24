import { AsyncLocalStorage } from 'node:async_hooks';
import { Pool, types } from 'pg';

import { config } from '../config';

import { describeError } from '../lib/describeError';

import type { PoolClient, QueryResult, QueryResultRow } from 'pg';

// pg returns bigint and numeric as strings and turns a date into midnight in this process's zone. Counts and sums fit
// well inside a double, results are numeric(5, 2), and a local day should stay the `YYYY-MM-DD` text Postgres computed.
types.setTypeParser(types.builtins.INT8, Number);
types.setTypeParser(types.builtins.NUMERIC, Number);
types.setTypeParser(types.builtins.DATE, (value) => value);

/** The one connection pool, which connects on first use, so the server starts even when Postgres is down. */
const pool = new Pool({
  connectionString: config.databaseUrl,
  max: 10,
  connectionTimeoutMillis: 5000,
  // Lets the process exit once its last request is answered, rather than wait on connections nobody is using.
  allowExitOnIdle: true,
  // The statement timeout ends a slow query on the server, and the longer client-side query timeout ends one a silent
  // Postgres never answers. The idle timeout ends a transaction whose connection died unheard, which would keep its
  // account locked for as long as TCP takes to notice. UTC, so a timestamp's text never depends on the server's zone.
  query_timeout: 15000,
  options: '-c timezone=UTC -c statement_timeout=10000 -c idle_in_transaction_session_timeout=10000',
});

pool.on('error', (err) => {
  console.error(`Unexpected database pool error: ${describeError(err)}`);
});

// The pool stops listening as it hands a client over, and a connection dropped with nobody listening would crash the
// process. This listener stays on for the client's life, so its next query fails instead and the request answers 503.
pool.on('connect', (client) => {
  client.on('error', () => undefined);
});

/** The connection holding the current transaction, which `query` sends through while `transaction` or `snapshot` runs. */
const current = new AsyncLocalStorage<PoolClient>();

/** Postgres SQLSTATE and Node socket codes that mean the connection is gone or unusable, as opposed to a genuine query error. */
const CONNECTION_ERROR_CODES = new Set([
  'ECONNREFUSED', 'ECONNRESET', 'ETIMEDOUT', 'ENOTFOUND', 'EHOSTUNREACH', 'ENETUNREACH', 'EAI_AGAIN', 'EPIPE',
  '08000', '08001', '08003', '08004', '08006', '08007', '08P01',
  '57P01', '57P02', '57P03',
]);

/** SQLSTATE `query_canceled`, raised when `statement_timeout` cancels a statement on a connection that still works. */
const QUERY_CANCELED = '57014';

/** SQLSTATE `foreign_key_violation`, raised when a row points at a cat the account hasn't met or an account that's gone. */
export const FOREIGN_KEY_VIOLATION = '23503';

/** Postgres out of reach or too slow, which the tail handler answers as a public 503 rather than a 500. */
export class DatabaseUnavailableError extends Error {
  readonly status = 503;
  readonly isPublic = true;

  /**
   * Wrap a failure that leaves the database out of reach.
   * @param cause - The underlying failure, which the tail handler logs and never sends
   */
  constructor(cause: unknown) {
    super('Service temporarily unavailable', { cause });
    this.name = 'DatabaseUnavailableError';
  }
}

/**
 * Read a database failure's code.
 * @param err - Any thrown value
 * @returns Its SQLSTATE, or Node's code when the connection itself failed (`ECONNREFUSED`), or `undefined` when it has none
 */
export function sqlState(err: unknown): string | undefined {
  return typeof err === 'object' && err !== null && 'code' in err && typeof err.code === 'string' ? err.code : undefined;
}

/**
 * Whether an error means the connection is gone or unusable, so the client must be discarded.
 * @param err - Any thrown value
 * @returns True for Postgres down, restarting or unresponsive, or a FATAL error
 */
function isConnectionError(err: unknown): boolean {
  if (typeof err !== 'object' || err === null) return false;
  const code = sqlState(err);
  if (code !== undefined && CONNECTION_ERROR_CODES.has(code)) return true;
  // A FATAL or PANIC error ends the session whatever its code.
  if ('severity' in err && (err.severity === 'FATAL' || err.severity === 'PANIC')) return true;
  return (
    'message' in err &&
    typeof err.message === 'string' &&
    /Connection terminated|server closed the connection|not queryable|ECONNREFUSED|timeout expired|timeout exceeded when trying to connect|Query read timeout/i.test(err.message)
  );
}

/**
 * Whether an error should read as the database being unavailable.
 * @param err - Any thrown value
 * @returns True for a lost connection or a statement timeout
 */
function isUnavailable(err: unknown): boolean {
  return isConnectionError(err) || sqlState(err) === QUERY_CANCELED;
}

/**
 * Probe the database connection as the server starts, logging whether Postgres answered.
 * @returns Resolves after the probe, whether it succeeded or failed, and requests that need the database answer 503
 *   until it's reachable
 */
export async function probeDb(): Promise<void> {
  try {
    await pool.query('SELECT 1');
    console.log('Connected to Postgres');
  } catch (err) {
    console.warn(`Postgres not reachable, so the API answers 503 until it recovers: ${describeError(err)}`);
  }
}

/**
 * Run a parameterized query, inside the current transaction when there is one.
 * @param text - SQL with `$1`, `$2`, ... placeholders, never with input interpolated
 * @param params - Values bound to the placeholders, in order
 * @returns The result set, its rows typed as `R`. An unavailable database (a lost connection or a statement timeout)
 *   rejects with a 503, and any other SQL error with itself
 */
export async function query<R extends QueryResultRow = QueryResultRow>(text: string, params: unknown[]): Promise<QueryResult<R>> {
  try {
    return await (current.getStore() ?? pool).query<R>(text, params);
  } catch (err) {
    throw isUnavailable(err) ? new DatabaseUnavailableError(err) : err;
  }
}

/**
 * Run `work` on one connection between `begin` and COMMIT.
 * @param begin - The statement that opens the transaction
 * @param work - The queries, made through `query` as usual
 * @returns Whatever `work` resolves to, once committed. Any failure rolls back and rejects, and a broken connection is
 *   discarded
 */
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
    // `query` has already wrapped a failure inside `work`, so judge the connection by the underlying error.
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

/**
 * Run writes in one read committed transaction, which every `query` inside `work` joins.
 * @param work - The reads and writes, made through `query` as usual
 * @returns Whatever `work` resolves to, once committed. Any failure rolls everything back and rejects
 */
export async function transaction<T>(work: () => Promise<T>): Promise<T> {
  return runInTransaction('BEGIN', work);
}

/**
 * Run a request's reads against one read-only snapshot, so separate queries agree even while another device writes.
 * @param read - The reads, made through `query` as usual
 * @returns Whatever `read` resolves to
 */
export async function snapshot<T>(read: () => Promise<T>): Promise<T> {
  return runInTransaction('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY', read);
}
