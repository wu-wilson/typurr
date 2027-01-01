---
paths:
  - "schema.sql"
  - "server/src/services/**/*.ts"
  - "server/src/lib/timeZone.ts"
---

# Database

## Queries

- Run parameterized SQL through `query` in `services/db.ts`, with no ORM. Pass a list as an array (`= ANY($2::text[])`).
- Group writes in `transaction`, and a request's reads in `snapshot` so they agree. Every `query` inside joins it through `AsyncLocalStorage`, so there's no client to pass around.
- `bigint` and `numeric` come back as numbers, and `date` as its `YYYY-MM-DD` text.
- The client's `DELETE_OVER_MS` is twice the pool's connect and statement timeouts added together, so change them together.
- pg's pool drops its error listener at checkout, so each client gets one of its own. Without it, a lost connection crashes the server.
- The server starts without Postgres and `GET /`, its health check, never queries it, so an outage means 503s and not a server that's down.
- Challenge lists go through the foreign keys' indexes and then sort. That takes about 1 ms for 2,000 challenges, so they don't need an index of their own.

## Locks and retries

- Call `lockUser` first in a transaction that reads the account's rows to decide what to write: a test, a box, a gift's claim or the seats. It's `FOR NO KEY UPDATE`, so a sign in's foreign key check doesn't wait for it.
- A change to one `users` row is a single `UPDATE` with no `lockUser`, since it takes the same row lock.
- Every write is idempotent. A test or a box looks up its idempotency key under the lock before it inserts, and a gift's claim or a challenge's link relies on `ON CONFLICT`.
- Name the target of an `ON CONFLICT`, so a clash on another key still raises.
- `deleteAccount` locks the account, then its challenges in id order, before it deletes. Two players who challenged each other can delete at once, and the cascades alone could deadlock.
- It stays one statement, since `DELETE_OVER_MS` allows for a single `statement_timeout`. Its `count(*) >= 0` is what makes Postgres take the locks.
- The seats' unique key isn't deferrable, so `seatCats` sends every cat home before it seats the list.

## Challenges

- An answer or a rematch settles in its test's transaction, after the test, which saves even when the challenge can't take it.
- The first answer to update the row wins, and `challenges_open_rematch_idx` picks between two players who send a rematch at once.
- `sendRematch` locks the other player's row before it touches a challenge, so their account's delete either waits or has already finished.
- A test's retry changes no challenge, only finds the one its first save used. When both players send a rematch at once, that can be one created just after the test, hence the minute in `sendRematch`'s last query.

## `schema.sql`

- It's the whole schema and idempotent, since `launch.sh` applies it on every start: identity ids, `text` with a `CHECK` instead of enum types, `IF NOT EXISTS`, and seeds with `ON CONFLICT`.
- Write each table whole. A new column goes inside its `CREATE TABLE`, never in an `ALTER` after it. The one `ALTER` adds the keys from `users` to `user_cats`, since the two tables point at each other.
- No deploy runs the file, and `IF NOT EXISTS` skips a table that's already there. So also give the user one idempotent query for a database that exists, to run on production before the code that needs it is deployed.

## Time

- Work out a local day in Postgres with the zone from `DAY_ZONE`. It falls back to UTC while Postgres doesn't know the stored zone, as after an upgrade that dropped it.
- Where clocks fall back over midnight, a day has two midnights. The stats start it at the first (`firstMidnight`).
- Call `updateTimeZone` outside any transaction, since a zone the table's check refuses raises an error that would end it. It finds that error by the check's default name, `users_time_zone_check`.
- `Intl` has to check a zone before Postgres does, since Postgres reads an unknown name with an offset, like `Abc/Def+100`, as a POSIX rule.
- `knownToPostgres` uses `pg_input_is_valid` because it never raises and `pg_timezone_names` reads every zone's file. The date it adds has to stay, since no zone is valid without one.
