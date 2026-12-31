---
paths:
  - "server/src/**/*.ts"
  - "cron/src/**/*.ts"
  - "schema.sql"
---

# Server Patterns

## Routes

- One `Router` per resource in `server/src/routes/` (`auth`, `me`, `tests`, `stats`, `cats`, `shop`, `boxes`, `gifts`, `account`), each mounted at `/api` in `index.ts`. `auth` has two, so sign in's window (`signInRouter`) mounts ahead of `loadSession` and sign out (`authRouter`) after it.
- A handler reads the session with `sessionOf(res)` (a public 401 without one, as a service throws for an account deleted meanwhile), parses its input with a schema through `parseInput` (which logs only each issue's path and code, and answers a failure with 400 and a short `{ error }`), then calls its services and shapes their answer. There are three exceptions: at `GET /api/cats/:id` an id that fails its schema answers 404 like any cat not met, sign out needs no session, and sign in's window drops a `tz` that fails its schema and lands back as `#error` on anything else that fails. SQL and business logic live in `server/src/services/`, never in a handler.
- Handlers are async with no try/catch. Express 5 passes a rejection to the tail `errorHandler`.
- A service reports an expected refusal as a result the route turns into a status: `openBox`'s `short`, `noStarter` and `allMet` answer 409, and `chooseCat` or `seatCats` returning `false`, or `claimGift` returning `null`, answers 404. 403 is only for the origin check.
- Only Download my data is compressed (`compression()` on its route), since the other answers are small. A saved test is about 680 bytes of its JSON and 120 compressed, which gets a few years of daily tests through a slow connection within the app's `API_TIMEOUT_MS`.
- An unknown path answers a JSON 404.

## Validation

- One schema per input in `server/src/schemas/` (`{Name}BodySchema` in `{name}Body.ts`, `CatParamsSchema`, `GiftParamsSchema`, `StatsQuerySchema`), with shared fields and the check that a length goes with its mode in `fields.ts`, and sign in's own cookie (`PendingSchema`) beside its route in `auth.ts`, which checks the code and state in Google's answer by hand. The game's limits (the lengths, the seats, a words test's longest run) come from `constants.ts`, and caps that only guard the input, like a test's most characters or a gift id's largest `integer`, sit beside their schema.
- `POST /api/tests` carries one test (`TestInputSchema`) and the device's time zone. The zone is only capped in length, since a zone the server can't use is ignored, never refused. A settings patch drops unknown keys. An account reads back only the settings a patch takes (`loadAccount`), so a stored key that names none never reaches `GET /api/me` or the file.
- Never trust the browser's numbers. `lib/typing.ts` recomputes wpm, raw and accuracy and runs the plausibility checks, and a test's `finished_at` is the server's clock.

## Database

- Parameterized SQL only (`$1`, `$2`) through `query` in `services/db.ts`, with no ORM. Pass lists as arrays (`= ANY($2::text[])`, `array_position($2::text[], cat_id)`).
- The pool is `max: 10`, with a 5s connect timeout, a 10s `statement_timeout`, a 15s client `query_timeout`, a 10s `idle_in_transaction_session_timeout` so a lost connection can't keep an account locked, and every session in UTC. The client's `DELETE_OVER_MS` is worked out from the first two. Its type parsers return `bigint` and `numeric` as numbers and `date` as its `YYYY-MM-DD` text.
- `transaction(work)` runs writes in one read committed transaction, and `snapshot(read)` runs a request's reads in one read-only repeatable read snapshot so separate queries agree. Every `query` inside joins it through `AsyncLocalStorage`.
- A write that saves a test, opens a box, claims a gift or changes an account's seats calls `lockUser` first (`SELECT ... FOR NO KEY UPDATE`, which a sign in's foreign key check needn't wait for), so writers take turns. Wearing a cat, picking the profile cat and patching settings are one `UPDATE` each, which takes the same row lock.
- `countKibble` counts the balance from indexes (tests with an earning slot, claimed gifts by the claims' key, cats with no starter slot), inside the caller's transaction or snapshot.
- An `ON CONFLICT` names its target (`ON CONFLICT (google_sub)`), so a clash on another key raises an error instead of passing quietly. A save looks up its `clientId` and a box its `requestId` under the lock before inserting, so a retry answers with the first result, and a gift's claim inserts with `ON CONFLICT (user_id, gift_id) DO NOTHING` under the lock, so a retry or a parallel claim answers the same and counts once. The seat key isn't deferrable, so `seatCats` sends every cat home before seating the list in order.
- Postgres down or slow answers 503: `query` wraps a lost connection or a statement timeout in `DatabaseUnavailableError` and keeps the cause for the logs. Each client gets an error listener of its own, since pg's pool drops its one at checkout and a lost connection would crash the server. The pool connects on first use, so the server starts even when Postgres is unreachable (`probeDb` only logs whether it answered), and the health check (`GET /`) needs no database.
- `schema.sql` is the one schema and stays idempotent: identity ids, `text` with `CHECK (... IN (...))` instead of enum types, `IF NOT EXISTS`, and seeds with `ON CONFLICT`. A change after launch goes in as an idempotent statement before the code that needs it. No deploy runs `schema.sql`, so give the user the statement to run on production's database before that code is deployed.

## Time

- A test's local day is its finish time in the account's zone, worked out by Postgres (`now() AT TIME ZONE`). Every query that works out a day takes the zone from `DAY_ZONE` in `services/users.ts`: the stored one, or UTC while Postgres doesn't know it, as after an upgrade that dropped it. The stored zone stays until a device sends another the server can use. Where clocks fall back over midnight a day has two, and the stats start it at the first (`firstMidnight`).
- Sign in and every test send the device's zone, and `updateTimeZone` keeps it outside any transaction: it maps legacy names through `lib/timeZone.ts` and ignores a zone Node's `Intl` or Postgres doesn't know, or whose name the table's check refuses (like `CET`). Postgres names that check `users_time_zone_check`, and `failsZoneCheck` looks for the name, so under any other name a refused zone would fail the save or the sign in. `Intl` checks first, since Postgres reads an unknown name with an offset, like `Abc/Def+100`, as a POSIX rule.
- `knownToPostgres` asks with `pg_input_is_valid`, which answers without an error, since one would end the transaction or snapshot it runs in, and without reading every zone's file, as `pg_timezone_names` does. The date it adds has to stay, since no zone is valid without one.
- Times go out as ISO 8601 in UTC, and dates as `YYYY-MM-DD`.

## Security

- The visitor's address is `X-Real-IP`, which Railway's edge sets, replacing any the visitor sends. Don't use `trust proxy`: the edge adds its own address to `X-Forwarded-For`, so `req.ip` would be the edge's.
- Every `/api` response is `no-store`. A state changing request needs an `Origin` on `config.allowedOrigins` and a JSON body, or `checkOrigin` answers 403. CORS allows the same origins with credentials, `GET`, `POST`, `PUT` and `DELETE`, and the `Content-Type` header.
- `securityHeaders` sends `nosniff`, a trimmed referrer and `frame-ancestors 'none'`, the same three as `serve.json`.
- JSON bodies are capped at 100 KB and parsed after the origin check, so a request that would be refused is never read.
- Rate limits (`express-rate-limit`, in memory, per hour) key on the account when signed in and on the IP otherwise, with IPv6 grouped by /56. Writes have four buckets at `config.writeRateLimitPerHour` (test saves, boxes, settings, and other account changes, gift claims, sign out and delete among them). Sign in's start and callback key on the IP at `config.signInRateLimitPerHour` (room for a classroom behind one address), so each sign in counts twice. Reads share one bucket at `config.readRateLimitPerHour`, except Download my data, which has its own at `config.exportRateLimitPerHour`. Every `/api` route takes one, and `loadSession` runs before them all but sign in's window, which reads its cookies itself.
- The session cookie is `__Host-session` in production and `session` in development (Safari drops Secure cookies on localhost): `HttpOnly`, `SameSite=Lax`, `Secure` in production, holding 32 random bytes in base64url. The database keeps only the token's SHA-256, so a copy of it can't sign anyone in, and a session slides once a day with a fresh `Max-Age` and ends after `SESSION_DAYS` (180) idle days. Signing in issues a new token and ends the one the request carried, and deleting the account clears the cookie.
- Sign in runs in a window the app opens. `GET /api/auth/google/start` keeps a one-time state, a PKCE verifier and the device's zone in a 10 minute `sign-in` cookie (`__Host-sign-in` in production) and sends the window to Google. `GET /api/auth/google/callback` checks the state in constant time (a mismatch leaves the cookie, which may be a newer sign in's), exchanges the code with the client secret (`finishGoogleSignIn`), checks the ID token against `config.googleClientId`, starts the session and sends the window to the first allowed origin's `signed-in.html`, with `#ok=` and the account's Google `sub`, which tabs compare with their own and which a fragment keeps from any server, or `#error`. Sign in is on only with the client id and its secret, and every failure, the rate limit and Google or the database out of reach included, lands as `#error`. A request to Google times out after 10s, and an unanswered one is tried three times. The library's messages can quote the token or a whole page, so a refusal logs at most a status and an error code. The account keeps Google's `sub`, email and `given_name` (or `name`), refreshed at each sign in.
- **Never leak raw errors.** `errorHandler` sends `err.message` only when the error carries `isPublic: true` (`HttpError`, `DatabaseUnavailableError`). Otherwise a 4xx says "Bad request" (413 "Request too large") and a 5xx "Something went wrong. Try again." It logs a 5xx's status, type and message with its cause or stack, a 4xx that isn't public (bad JSON, a body over the cap) by status and type alone, and a public 4xx not at all, since its request's line already shows it. A thrown value that isn't an Error answers 500 and logs its value with no stack. Neither it nor sign in's window logs an error object, since body-parser hangs the raw body on its errors and Google's library the request, so both describe an unexpected one by its code, message and stack (`describeWithStack`).

## Environment and Logging

- Env vars are read once at startup into a typed `config`, each with a working local default. A production start (`NODE_ENV=production`, which Railpack sets) stops when a required one is missing (`DATABASE_URL`, `API_URL`, `ALLOWED_ORIGINS`, `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` on the server, `DATABASE_URL` in the cron), and a malformed number falls back to its default.
- On `SIGTERM`, as a new deploy takes over, the server stops listening, closes each connection after one more answer (the edge's never fall idle) and exits once its open requests finish, for which `drainingSeconds` in `.railway/railway.ts` gives it 20 seconds, as long as the app waits for an answer (`API_TIMEOUT_MS`).
- `requestLogger` logs one line per request as its response closes (method, path, status, duration and the account's id when signed in), with `closed early` in place of the status when the client leaves before the answer. Routes and services log an outcome by account id (`Signed in: account 12`, `Test refused for account 12: speed`), never a name, email, token, body or header.

## The Cleanup Cron

- `cron` is a one-shot with no HTTP surface: it deletes sessions past `expires_at`, logs the count, closes its pool and exits, with 1 on a database failure. Its pool is `max: 1` with a 5s connect timeout, a 30s statement timeout and a 45s query timeout, and a 5s grace timer forces the exit if a half-closed socket would keep the process alive. Railway runs it daily at 09:00 UTC and never restarts it.
