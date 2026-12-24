import express from 'express';

import { config } from './config';
import { corsPolicy } from './middleware/cors';
import { errorHandler } from './middleware/errorHandler';
import { noStore } from './middleware/noStore';
import { checkOrigin } from './middleware/originCheck';
import { requestLogger } from './middleware/requestLogger';
import { securityHeaders } from './middleware/securityHeaders';
import { loadSession } from './middleware/session';
import { accountRouter } from './routes/account';
import { authRouter, signInRouter } from './routes/auth';
import { boxesRouter } from './routes/boxes';
import { catsRouter } from './routes/cats';
import { giftsRouter } from './routes/gifts';
import { meRouter } from './routes/me';
import { shopRouter } from './routes/shop';
import { statsRouter } from './routes/stats';
import { testsRouter } from './routes/tests';
import { probeDb } from './services/db';
import { isGoogleSignInOn } from './services/google';

import { describeError } from './lib/describeError';

const app = express();

app.disable('x-powered-by');

// Middleware
app.use(requestLogger);
app.use(securityHeaders);
app.use(corsPolicy);

// Health check (Railway healthcheckPath). It needs no database, so the checker always reaches it.
app.get('/', (_req, res) => {
  res.json({ status: 'ok' });
});

// Every API response is no-store, and a state changing request needs an allowed Origin and a JSON body.
app.use('/api', noStore, checkOrigin);

// Sign in's window reads its cookies itself and lands back on any failure, so it goes before the session loads.
app.use('/api', signInRouter);

// The session loads before the limiters, which key on the account when there is one. Bodies are parsed after the origin
// check, so a request that would be refused is never read.
app.use('/api', loadSession, express.json({ limit: '100kb' }));

// Routes
app.use('/api', authRouter);
app.use('/api', meRouter);
app.use('/api', testsRouter);
app.use('/api', statsRouter);
app.use('/api', catsRouter);
app.use('/api', shopRouter);
app.use('/api', boxesRouter);
app.use('/api', giftsRouter);
app.use('/api', accountRouter);

// Unknown paths answer in JSON like everything else.
app.use((_req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// Error handler (tail)
app.use(errorHandler);

/**
 * Log why the API could not start and exit non-zero.
 * @param err - The failure, logged as its code and message
 */
function fail(err: unknown): void {
  console.error(`Failed to start Typurr API: ${describeError(err)}`);
  process.exit(1);
}

// Start (after the DB connection probe)
probeDb()
  .then(() => {
    // Express 5 calls back with the error when the port can't be bound, rather than rejecting.
    const server = app.listen(config.port, (err?: Error) => {
      if (err) {
        fail(err);
        return;
      }
      console.log(`Typurr API running on port ${config.port}${isGoogleSignInOn() ? '' : ', with sign in off'}`);
    });
    // Railway sends SIGTERM as a new deploy takes over. Open requests finish, and then nothing keeps the process alive. A
    // connection the edge goes on using would never fall idle, so each closes after one more answer.
    process.on('SIGTERM', () => {
      console.log('Typurr API stopping once its open requests finish');
      server.maxRequestsPerSocket = 1;
      server.close();
    });
  })
  .catch(fail);
