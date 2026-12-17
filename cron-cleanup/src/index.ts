import { closePool, deleteExpiredSessions } from './db';

import { describeError } from './lib/describeError';

/** How long (ms) the run waits after closing the pool before forcing its exit. */
const EXIT_GRACE_MS = 5000;

/**
 * Delete expired sessions and log the count, exiting 1 only on a database failure.
 * @returns Resolves once the run has logged and closed its pool, never rejecting
 */
async function main(): Promise<void> {
  let exitCode = 0;

  try {
    const deleted = await deleteExpiredSessions();
    console.log(`Cleanup complete: ${deleted} expired session(s) deleted`);
  } catch (err) {
    console.error(`Cleanup failed: ${describeError(err)}`);
    exitCode = 1;
  } finally {
    try {
      await closePool();
    } catch (err) {
      console.error(`Pool close failed: ${describeError(err)}`);
    }
  }

  // Exit once the logs have flushed, or after a grace period if a pooled socket left half-closed by a silent Postgres
  // would otherwise keep the process alive.
  process.exitCode = exitCode;
  setTimeout(() => process.exit(exitCode), EXIT_GRACE_MS).unref();
}

// main catches every failure itself, so nothing is left to reject.
void main();
