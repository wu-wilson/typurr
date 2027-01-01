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
- Don't add an index for the challenge lists. They find an account's challenges through two indexes, one for each player and their test, then sort them. That takes about 1 ms for 2,000.

## Locks and retries

- Call `lockUser` first in a transaction that reads the account's rows to decide what to write: a test, a box, a gift's claim or the seats. It's `FOR NO KEY UPDATE`, so a sign in's foreign key check doesn't wait for it.
- Keep `transaction` read committed. A writer that waited for the lock has to see what the one before it saved, or both take the same earning slot and one fails.
- A change to one `users` row is a single `UPDATE` with no `lockUser`, since it takes the same row lock.
- Keep `idle_in_transaction_session_timeout`, which frees an account's lock when its connection is lost.
- Every write is idempotent. A test or a box looks up its idempotency key under the lock before it inserts, and a gift's claim or a challenge's link relies on `ON CONFLICT`.
- Name the target of an `ON CONFLICT`, so a clash on another key still raises.
- The seats' unique key isn't deferrable, so `seatCats` sends every cat home before it seats the list.

## Challenges and deletes

- An answer or a rematch settles in its test's transaction, after the test, which saves even when the challenge can't take it.
- The first answer to update the row wins, and `challenges_open_rematch_idx` picks between two players who send a rematch at once.
- `sendRematch` takes `FOR KEY SHARE` on the other player before it touches a challenge, so it waits for their delete and not for their tests. With a stronger lock, two players who send a rematch at once deadlock.
- `deleteAccount` takes `FOR UPDATE` on the account, since `lockUser`'s weaker lock lets that `FOR KEY SHARE` through, and then the delete and the rematch can deadlock.
- It locks the account's challenges next, in id order. Two players who challenged each other can delete at once, and the cascades alone could deadlock.
- Keep the whole delete in one statement, since the client's `DELETE_OVER_MS` allows for no more. Its `count(*) >= 0` is what makes Postgres take the locks.
- A test's retry changes no challenge, only finds the one its first save used. When both players send a rematch at once, that can be one created just after the test, hence the minute in `sendRematch`'s last query.

## `schema.sql`

- It's the whole schema and idempotent, since `launch.sh` applies it on every start: identity ids, `text` with a `CHECK` instead of enum types, `IF NOT EXISTS`, and seeds with `ON CONFLICT`.
- Write each table whole. A new column goes inside its `CREATE TABLE`, never in an `ALTER` after it. The one `ALTER` adds the keys from `users` to `user_cats`, since the two tables point at each other.
- No deploy runs the file, and `IF NOT EXISTS` skips a table that's already there. So also give the user one idempotent query for a database that exists, to run on production before the code that needs it is deployed.

## Time

- Take a player's local day from `LOCAL_DAY`, whose zone is `DAY_ZONE`. That falls back to UTC while Postgres doesn't know the stored zone, as after an upgrade that dropped it.
- Where clocks fall back over midnight, a day has two midnights. The stats start it at the first (`firstMidnight`).
- Call `updateTimeZone` outside any transaction, since a zone the table's check refuses raises an error that would end it. It knows that error by the check's default name, `users_time_zone_check`, so the check has to keep it.
- `Intl` has to check a zone before Postgres does, since Postgres reads an unknown name with an offset, like `Abc/Def+100`, as a POSIX rule.
- `knownToPostgres` asks `pg_input_is_valid`, which answers false for an unknown zone. A cast would raise and end the transaction, and `pg_timezone_names` reads every zone's file.
- Keep the date it puts before the zone. It asks about a `timestamptz`, and a zone alone isn't one.
