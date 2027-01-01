---
paths:
  - "server/src/**/*.ts"
  - "cron/src/**/*.ts"
---

# Server Patterns

## Routes

- One `Router` per resource in `routes/`, mounted at `/api` in `index.ts`. A handler reads the session with `sessionOf(res)`, parses its input with `parseInput`, calls a service and shapes the answer. SQL and business logic stay in `services/`.
- Handlers are async with no try/catch. Express 5 passes a rejection to `errorHandler`.
- A service returns an expected refusal as a result (`openBox`'s `noStarter`), and the route throws it as an `HttpError`: 409 for what can't be done now, 404 for what isn't the account's. 403 belongs to the origin check. Only `short` is written by hand, since it also sends the kibble. A `switch` over a result handles the refusals and leaves the success after it, so `tsc` fails on one it misses.
- An account can be deleted after `loadSession` finds it, so a service that finds no row for it throws a public 401.
- Only Download my data is compressed, so that years of tests still arrive within the app's `API_TIMEOUT_MS`. The other answers are small.

## Validation

- One Zod schema per input in `schemas/`, with shared fields in `fields.ts`. The game's limits come from `constants.ts`, and a cap that only guards the input sits beside its schema.
- Never trust the browser's numbers. `lib/typing.ts` recomputes wpm, raw and accuracy and refuses a test that isn't plausible, and `finished_at` is the server's clock.
- Hold anything another player will see to a strict pattern, as `.claude/rules/challenge-input.md` describes.
- A time zone the server can't use is ignored, never refused, so its schema only caps the length.
- `loadAccount` returns only the settings a patch accepts, so a retired one left in the database never goes out.

## Security

- A change needs an allowed `Origin` and a JSON body, or `checkOrigin` answers 403. One with nothing to say still sends `{}`. A new method or header has to go in `cors.ts` too, including one the app reads from an answer.
- Every `/api` route takes a limiter from `rateLimiter.ts`: `readLimiter` for a read, `accountLimiter` for a change without a bucket of its own. They count in memory, by account or by IP when signed out.
- The visitor's IP is `X-Real-IP`, which Railway's edge sets over anything the visitor sends. Don't use `trust proxy`: the edge adds its own address to `X-Forwarded-For`, so `req.ip` would be the edge's.
- `loadSession` checks a body's `sub` and names the session's account in `Account-Sub` on every route, so a new endpoint is covered. It checks in the session's own query, ahead of the rate limits, so a mismatch doesn't extend the session or count against a limit.
- Keep the order in `index.ts`: JSON is parsed after the origin check, so a refused request is never read, and before `loadSession`, which needs the `sub`.
- `securityHeaders` sends the same three headers as `client/serve.json`. Change them together.

## Errors and logging

- Never leak a raw error. `errorHandler` sends `err.message` only for a public error, meaning an `HttpError` (`DatabaseUnavailableError` extends it).
- Log outcomes by account id (`Signed in: account 12`), never a name, email, `sub`, token, body or header. `parseInput` logs only each issue's path and code.
- Never log an error object, since body-parser hangs the raw body on its errors and Google's library the request. Use `describeError`, or `describeWithStack` for an unexpected one.
- Log a 4xx that isn't public by its status and type alone, as `errorHandler` does. The message of a JSON error quotes the body.
- `requestLogger` leaves out the query, since Google's code comes back in one.
- A challenge's id is its link's only secret, so it's logged only in the path of its own request.

## Config and shutdown

- Env vars are read once at startup in `config.ts`, each with a working local default. A missing required one stops the start in production, and a malformed number stops it anywhere.
- On `SIGTERM`, `maxRequestsPerSocket = 1` closes each connection after one more answer, since the edge's never fall idle. `drainingSeconds` in `.railway/railway.ts` has to match the app's `API_TIMEOUT_MS`.
- The cron's grace timer forces the exit when a half-closed socket would keep the process alive.
