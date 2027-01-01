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
import { challengesRouter } from './routes/challenges';
import { giftsRouter } from './routes/gifts';
import { meRouter } from './routes/me';
import { shopRouter } from './routes/shop';
import { statsRouter } from './routes/stats';
import { testsRouter } from './routes/tests';
import { probeDb } from './services/db';
import { isGoogleSignInOn } from './services/google';

import { describeError } from './lib/describeError';
import { HttpError } from './lib/httpError';

const app = express();

app.disable('x-powered-by');

app.use(requestLogger);
app.use(securityHeaders);
app.use(corsPolicy);

app.get('/', (_req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api', noStore, checkOrigin);
app.use('/api', signInRouter);
app.use('/api', express.json({ limit: '100kb' }), loadSession);

app.use('/api', authRouter);
app.use('/api', meRouter);
app.use('/api', testsRouter);
app.use('/api', statsRouter);
app.use('/api', catsRouter);
app.use('/api', shopRouter);
app.use('/api', boxesRouter);
app.use('/api', giftsRouter);
app.use('/api', challengesRouter);
app.use('/api', accountRouter);

app.use(() => {
  throw new HttpError(404, 'Not found');
});

app.use(errorHandler);

function fail(err: unknown): void {
  console.error(`Failed to start Typurr API: ${describeError(err)}`);
  process.exit(1);
}

probeDb()
  .then(() => {
    const server = app.listen(config.port, (err?: Error) => {
      if (err) {
        fail(err);
        return;
      }
      console.log(`Typurr API running on port ${config.port}${isGoogleSignInOn() ? '' : ', with sign in off'}`);
    });
    process.on('SIGTERM', () => {
      console.log('Typurr API stopping once its open requests finish');
      server.maxRequestsPerSocket = 1;
      server.close();
    });
  })
  .catch(fail);
