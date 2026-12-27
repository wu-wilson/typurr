import { closePool, deleteExpiredSessions } from './db';

import { describeError } from './lib/describeError';

const EXIT_GRACE_MS = 5000;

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

  process.exitCode = exitCode;
  setTimeout(() => process.exit(exitCode), EXIT_GRACE_MS).unref();
}

void main();
