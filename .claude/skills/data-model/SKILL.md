---
name: data-model
description: The seven tables, how the balance is counted, and the JSON contract for every endpoint. Read before writing server queries or client calls.
---

# Typurr data model and API contract

Only signed in players are kept. A guest can type and see a result, and nothing they do is saved anywhere. Signed in, the server is the only copy: the client holds the account in memory and every action calls the API.

## Tables (see `schema.sql`)

- **cats** `(id PK, rarity, look)`: the 50 seeded cats. Names, art and colors ship with the client.
- **users** `(id PK, google_sub UNIQUE, email, name, time_zone, settings, worn_cat_id, profile_cat_id, created_at)`. `settings` holds only the keys a player chose, and `created_at` says which gifts to everyone reach the account. `(id, worn_cat_id)` and `(id, profile_cat_id)` are foreign keys to `user_cats`, so both are cats the account has. A NULL `profile_cat_id` means the worn cat.
- **sessions** `(token_hash PK, user_id FK, expires_at)`. Only the SHA-256 of the cookie's token is stored.
- **user_cats** `(user_id, cat_id) PK`, `starter_slot` (1 to 3, NULL for a shop cat), `request_id` (the box's idempotency key), `out_slot` (1 to 8, NULL when home), `met_at`. Each account's starter slots, request ids and seats are unique, and none of those keys is deferrable.
- **kibble_gifts** `(id PK, user_id FK, amount, message, given_at)`: kibble given by hand, 1 to 10000, with a message of 200 characters at most or none. `user_id` is one account, or NULL for every account made by then (`given_at >= users.created_at`). `(user_id, given_at)` finds both kinds.
- **kibble_gift_claims** `(user_id, gift_id) PK`, `claimed_at`: the gifts an account claimed, which are all its balance counts. Its key on `gift_id` has no cascade, so a claimed gift can't be deleted, and an index on it serves that check. An account delete takes its own gifts and their claims in the one statement.
- **tests** `(user_id, client_id) PK`, the mode, length, punctuation, numbers, word list, the cat worn, `finished_at` (the server's clock), `duration_ms`, the four character counts, `wpm`, `raw_wpm`, `accuracy`, `consistency`, `key_counts`, `earn_date` and `earn_slot` (both NULL when it earned nothing), `was_best`. `(user_id, cat_id)` is a foreign key to `user_cats`, and an earning day must sit within a day of the finish's UTC date.

## Rules the database and the server keep

- **The balance isn't stored.** It's `20 × tests with an earn slot + the claimed gifts' amounts − 100 × cats with no starter slot`, two index-only counts and a sum over the claims' key, and it's never below 0 because a box only opens when it covers the cost.
- **Five earning slots a day** per account, on the test's local day in the account's time zone, for a test saved while the account wears a cat, which it does from its first cat on.
- **Locks.** Every write that saves a test, opens a box, claims a gift or changes the seats locks the user row first with `SELECT ... FOR NO KEY UPDATE`. Wearing a cat, picking the profile cat and patching settings are one `UPDATE` each, which takes the same lock.
- **Retries save once.** A test's `clientId` and a box's `requestId` are looked up under the lock before the insert, so a retry answers with the first result. A gift's claim inserts with `ON CONFLICT DO NOTHING`, so a retry or a parallel claim answers the same and counts once.
- **Upserts name their conflict target**, like `ON CONFLICT (google_sub)`.

## Shared shapes

Ids: a cat id is its lowercase name (`miso`). `clientId` and `requestId` are UUIDs the browser makes, so a retried request saves once. Times are ISO 8601 strings, dates `YYYY-MM-DD`.

```ts
type Mode = 'time' | 'words';            // time: 15, 30, 60 seconds. words: 10, 25, 50, 100
type KeyCounts = Record<string, [number, number]>;   // { "e": [presses, misses] }, one key per expected character

interface TestInput {                     // what the browser sends as a test ends
  clientId: string;
  mode: Mode; length: number; punctuation: boolean; numbers: boolean;
  wordList: 'english';
  durationMs: number;                     // typing time only, pauses excluded
  correctChars: number; incorrectChars: number; extraChars: number; missedChars: number;
  consistency: number;                    // 0 to 100, from per second raw speed
  keyCounts: KeyCounts;
}

interface OwnedCat { id: string; metAt: string; starterSlot: 1 | 2 | 3 | null; out: number | null }

interface Settings {                      // every key optional when stored
  defaultTest: { mode: Mode; length: number };
  quickRestart: 'tab' | 'off';
  caret: 'line' | 'block' | 'under';
  timeLeft: 'number' | 'bar' | 'off';
  liveSpeed: boolean;
  textSize: 's' | 'm' | 'l';
}

interface Best { mode: Mode; length: number; punctuation: boolean; numbers: boolean; wpm: number }

interface Gift { id: number; amount: number; message: string | null }   // message is null when there's none

interface Me {
  sub: string; name: string | null; email: string;   // name is Google's given_name, or its name
  kibble: number;
  cats: OwnedCat[];                       // oldest first
  worn: string | null; profile: string | null;
  settings: Partial<Settings>;
  startersLeft: number;                   // 3 minus the starter boxes opened
  earnsLeftToday: number;                 // 0 to 5, on today in the account's zone
  bests: Best[];                          // one per combination with a test
  testCount: number; timeTypedMs: number;
  gifts: Gift[];                          // not claimed yet, oldest given first: its own, and everyone's since it was made
}

interface TestResult {
  status: 'saved' | 'refused' | 'duplicate';   // refused saves nothing and zeroes the rest. duplicate returns the first result
  wpm: number; raw: number; accuracy: number;
  earnSlot: number | null;                // which of its local day's five slots it earned in
  best: boolean;
}
```

## Formulas (keep in step with `typing-engine`)

`wpm = correctChars / 5 / minutes`, `raw = (correctChars + incorrectChars + extraChars) / 5 / minutes`, `accuracy = 100 × correctChars / (correctChars + incorrectChars + extraChars + missedChars)`, all to two decimals, with accuracy 0 when nothing counts. The client computes them for a guest's result, for live speed, and to show a signed in result at once. The server computes all three as the test saves, and its numbers win.

## Endpoints

Every state changing request has a JSON body and an `Origin` on the allowlist, or it answers 403. Every error body has an `error` string. `/api` is `no-store`. Every `/api` route but sign in and sign out answers 401 without a session. Input that fails its schema answers 400, a body over 100 KB 413, a rate limit 429, and Postgres out of reach 503.

| Method and path | Body | Answers |
|---|---|---|
| `GET /` | | `{ status: 'ok' }`, no database |
| `GET /api/auth/google/start?tz=` | | A 302 to Google's sign in, keeping its state, PKCE verifier and the device's zone in a 10 minute cookie. With sign in off or over the rate limit, a 303 straight back to `signed-in.html#error` |
| `GET /api/auth/google/callback?code&state` | | Google's answer. Signs in and sets the session cookie, then a 303 to the app's `signed-in.html#ok=` and the account's `sub`, or `#error` when the state doesn't match, Google or the rate limit refuses, or Google or the database can't be reached |
| `POST /api/auth/sign-out` | `{}` | 204 and clears the cookie, even with no session |
| `GET /api/me` | | `Me`, or 401 |
| `POST /api/tests` | `{ test: TestInput, timeZone }` | `{ result: TestResult, kibble, earnsLeftToday }`. A refused test answers 200 with `status: 'refused'` |
| `GET /api/stats?mode&length&punctuation&numbers&range` | | `Stats`, below |
| `GET /api/cats/:id` | | `{ testsTogether, bestTogether }`, 404 for any id the account hasn't met, a malformed one included |
| `GET /api/shop` | | `{ cost: 100, odds: { common, rare, legendary }, left: { common, rare, legendary } }` |
| `POST /api/boxes` | `{ requestId, kind: 'starter' \| 'shop' }` | `{ cat: OwnedCat, kibble, worn }`. 409 `{ error, kibble }` when kibble is short, 409 when no starter box is left or every cat is met |
| `POST /api/gifts/:id/claim` | `{}` | `{ gift: Gift, kibble }`, the same again for a gift already claimed. 404 for a gift that isn't the account's own or one to everyone since it was made, and 400 for an id that isn't a positive `integer` |
| `PUT /api/me/worn` | `{ catId }` | 204, 404 when not owned |
| `PUT /api/me/profile` | `{ catId }` | 204, 404 when not owned |
| `PUT /api/me/out` | `{ out: string[] }`, eight at most, each once, seat order | 204, 404 when one isn't owned |
| `PUT /api/me/settings` | `{ settings: Partial<Record<keyof Settings, value \| null>> }` | 204. A null removes a key |
| `GET /api/account/export` | | the file, below |
| `DELETE /api/account` | `{}` | 204 and clears the cookie. Its sessions, cats, tests, own gifts and claims go with it |

```ts
type StatsRange = 'today' | '7d' | '30d' | 'all';   // local days in the account's zone. A missing range means 'all'

interface Stats {                         // one mode, length, punctuation and numbers, within the range
  testCount: number;
  counts: Record<StatsRange, number>;     // tests in each range, for the picker
  best: { wpm: number; finishedAt: string; catId: string | null } | null;
  last10: { wpm: number; accuracy: number; consistency: number } | null;
  previous10Wpm: number | null;           // up to 10 tests before the last 10, for "up 4"
  recent: { wpm: number; raw: number }[];   // the range's last 50, oldest first
  keys: KeyCounts;                        // summed over the range
}
```

On a cat page, `testsTogether` counts tests worn with that cat across every mode, and `bestTogether` is their highest wpm.

## The file

`Download my data` writes `{ format: 'typurr', version: 1, account, tests, cats, kibble, worn, profile, seats, settings, gifts }`. `account` is `{ sub, name, email, timeZone }`, `tests` are the saved tests with their results and `finishedAt`, `cats` are `OwnedCat`s and `seats` lists cat ids in seat order. `gifts` are every gift the account received, oldest given first, each `{ amount, message, givenAt, claimedAt }` with `claimedAt` null while it waits. Nothing reads a file back in.

## The browser

Nothing about a player is stored in the browser. The session is an `HttpOnly` cookie, and the account lives in memory as the `usePlayer` store's own fields, one flat copy the screens read directly (`sub`, `name`, `email`, `kibble`, `cats`, `worn`, `profile` and the rest, with `settings` filled in with this device's defaults and `startersLeft` no more than the cats not met yet, since each box holds one). `GET /api/me` fills it on load, where any read that fails, a 401 or no answer alike, means a guest, and `auth` stays `loading` until it settles. The store sends test saves, boxes, gift claims, changes, a delete, the download and reads of `/api/me` through one queue, one at a time in the order they were made, and an action made with no session here, or whose answer comes after a sign in, a sign out or a 401, changes nothing and resolves as `stale`, though a delete that went through still counts as done after a sign out. The one exception is Reduce motion, which belongs to the device, not the account, and is kept in `localStorage`. Tabs share the cookie, so a sign in, a sign out or a delete goes to the others over a `BroadcastChannel`, and the three share a Web Lock over the cookie (`typurr:cookie`). A sign in holds it alone, after every sign out and delete on its way in any tab. A sign out waits for another tab's sign in, and once its answer clears the cookie it tells the tabs again, so each drops any account it landed meanwhile. A delete pressed while another tab's sign in is on its way isn't sent, and fails. A claimed gift goes to the other tabs too, and they read the account again.
