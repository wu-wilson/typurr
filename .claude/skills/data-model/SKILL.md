---
name: data-model
description: The eight tables and the JSON contract for every endpoint. Read before writing server queries or client calls.
---

# Typurr data model and API contract

## Tables (see `schema.sql`)

- **cats** `(id PK, rarity, look)`: the 50 seeded cats. Names, art and colors ship with the client.
- **users** `(id PK, google_sub UNIQUE, email, name, time_zone, settings, worn_cat_id, profile_cat_id, created_at, challenge_name)`. `settings` holds only the keys a player chose, `challenge_name` is the name a player chose for challenges, 1 to 24 characters with no spaces around it and NULL until they do, and `created_at` says which gifts to everyone reach the account. `(id, worn_cat_id)` and `(id, profile_cat_id)` are foreign keys to `user_cats`, so both are cats the account has. A NULL `profile_cat_id` means the worn cat.
- **sessions** `(token_hash PK, user_id FK, expires_at)`.
- **user_cats** `(user_id, cat_id) PK`, `starter_slot` (1 to 3, NULL for a shop cat), `request_id` (the box's idempotency key), `out_slot` (1 to 8, NULL when home), `met_at`. Each account's starter slots, request ids and seats are unique.
- **kibble_gifts** `(id PK, user_id FK, amount, message, given_at)`: kibble given by hand. `user_id` is one account, or NULL for every account made by then (`given_at >= users.created_at`). `(user_id, given_at)` finds both kinds.
- **kibble_gift_claims** `(user_id, gift_id) PK`, `claimed_at`: the gifts an account claimed. Its key on `gift_id` has no cascade, with an index for the check a gift's delete makes. An account delete takes its own gifts and their claims in the one statement.
- **tests** `(user_id, client_id) PK`, the mode, length, punctuation, numbers, word list, the cat worn, `finished_at`, `duration_ms`, the four character counts, `wpm`, `raw_wpm`, `accuracy`, `consistency`, `key_counts`, `earn_date` and `earn_slot` (both NULL when it earned nothing), `was_best`. `(user_id, cat_id)` is a foreign key to `user_cats`.
- **challenges** `(id PK, challenger_id, challenger_test, challenger_speeds, words, opponent_id FK, opponent_test, opponent_speeds, seen, created_at, answered_at)`: one test's words, sent to one other player. Each player with their test is a foreign key to `tests`, where the speed, accuracy, cat and kind of test live, so deleting either account deletes the challenge. The speeds are the wpm so far at each second. It's in one of three states:
  - an open link has no opponent, and a test has one at most (`challenges_open_link_idx`). Asking for it again starts its week over.
  - an open rematch, sent straight to the other player's account, has only `opponent_id`, and a pair has one at most, whoever sent it (`challenges_open_rematch_idx`). One that ran out holds that place until the pair's next replaces it.
  - an answered one has every opponent column and `answered_at`. It was a rematch if `created_at` is its challenger's test's `finished_at`, since the two save in one transaction, and a link if it's later. A test answers one challenge at most.

  An open one runs out `CHALLENGE_DAYS` (7) after `created_at`, and `challenges_in_time_check` holds an answer to the same week. `seen` is whether the player it's news for has opened it: a rematch's opponent, then the challenger once it's answered, so an answer sets it back to false.

The `economy` skill has how a test takes its earning slot and how the balance is counted, and `.claude/rules/server-patterns.md` how writes take turns and a retry saves once.

## Shared shapes

Ids: a cat id is its lowercase name (`miso`). `clientId` and `requestId` are UUIDs the browser makes, so a retried request saves once. Times are ISO 8601 strings, dates `YYYY-MM-DD`.

```ts
type Mode = 'time' | 'words';            // time: 15, 30, 60 seconds. words: 10, 25, 50, 100
type KeyCounts = Record<string, [number, number]>;   // { "e": [presses, misses] }, one printable ASCII key per expected character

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

interface ChallengeNews {                 // name is the other player's, null for none
  id: string; kind: 'finished' | 'rematch'; name: string | null;   // their challenge was answered, or another player's rematch waits for them
}

interface Me {
  sub: string; name: string | null; email: string;   // name is Google's given_name, or its name
  challengeName: string | null;           // what other players see: the name they chose, or the first word of Google's, null for neither
  kibble: number;
  cats: OwnedCat[];                       // oldest first
  worn: string | null; profile: string | null;
  settings: Partial<Settings>;
  startersLeft: number;                   // 3 minus the starter boxes opened. The client stops it at the cats not met yet
  earnsLeftToday: number;                 // 0 to 5, on today in the account's zone
  bests: Best[];                          // one per combination with a test
  testCount: number; timeTypedMs: number;
  gifts: Gift[];                          // not claimed yet, oldest given first: its own, and everyone's since it was made
  challengeNews: ChallengeNews[];         // the latest 20 the player hasn't opened, oldest first
  challengeTurns: number;                 // open rematches for them to type, opened or not, 50 at most like the list
}

interface TestKind { mode: Mode; length: number; punctuation: boolean; numbers: boolean }

interface Side {                          // one player's half of a challenge
  name: string | null;                    // the only name another player is told: the one they chose, or the first word of Google's, null for neither
  catId: string | null;                   // the cat worn for that test, or the one worn now, null for neither
  wpm: number;                            // whole, as it's shown, so the higher one wins and equal ones tie
  accuracy: number;
  speeds: number[];                       // the wpm so far at each second, whole
}

type Challenge =
  | { status: 'open'; id: string; kind: TestKind; words: string[]; rematch: boolean; them: Side }   // for the visitor to type
  | { status: 'waiting'; id: string }     // their own, not answered yet
  | { status: 'own'; id: string }         // their own, only ever as a test's answer, below
  | { status: 'done'; id: string; kind: TestKind; you: Side; them: Side;   // answered, for its two players
      unseen: boolean;                                       // true until the challenger has opened it, never for the one who answered
      wins: { you: number; them: number } | null;            // between the two up to this one, null on their first
      rematch: { id: string; turn: 'you' | 'them' } | null } // the one open between the two now, and who types it
  | { status: 'taken' | 'expired'; id: string; name: string | null; catId: string | null };   // the challenger's. taken is for anyone but its players

type TestChallenge =                      // what a test was typed for, sent and saved with it
  | { id: string; speeds: number[] }      // answers a challenge
  | { rematchOf: string; words: string[]; speeds: number[] };   // sends the other player of a finished one a rematch

interface ListedChallenge {               // name and catId are the other player's, as in a Side
  id: string; name: string | null; catId: string | null;
}

interface ChallengeLists {                // each list newest first, 50 at most
  yourTurn: ListedChallenge[];            // open rematches for them to type
  waiting: (ListedChallenge & {           // their own open ones
    rematch: boolean;                     // false for a link, which has no other player yet, so no name or cat
    expiresAt: string;
  })[];
  finished: (ListedChallenge & { wpm: { you: number; them: number } })[];   // whole, so the higher one wins and equal ones tie
}

interface ServerResult {
  status: 'saved' | 'refused' | 'duplicate';   // refused saves nothing and zeroes the rest. duplicate returns the first result
  wpm: number; raw: number; accuracy: number;
  earnSlot: number | null;                // which of its local day's five slots it earned in
  best: boolean;                          // never for a combination's first test
}
```

## Endpoints

Every error body has an `error` string. Every `/api` route but sign in, sign out and opening a challenge's link answers 401 without a session. Input that fails its schema answers 400, a body over the cap 413, a rate limit 429, and Postgres out of reach 503.

Any change can carry `sub: string` beside the fields below, the `Me.sub` of the account it's meant for, so one made as another tab switches accounts can't land on the wrong one. When the session is another account's, it answers 412 `{ error }` and changes nothing. That's not a 401, which means there's no session or its account is gone. Without a `sub`, a change applies to the session's account. Sign out doesn't need one.

| Method and path | Body | Answers |
|---|---|---|
| `GET /` | | `{ status: 'ok' }` |
| `GET /api/auth/google/start?tz=` | | A 302 to Google's sign in. With sign in off or over the rate limit, a 303 straight back to `signed-in.html#error` |
| `GET /api/auth/google/callback?code&state` | | Google's answer. Signs in and sets the session cookie, then a 303 to the app's `signed-in.html#ok=` and the account's `sub`, or `#error` on any failure |
| `POST /api/auth/sign-out` | `{}` | 204 and clears the cookie, even with no session |
| `GET /api/me` | | `Me`, or 401 |
| `POST /api/tests` | `{ test: TestInput, timeZone, challenge?: TestChallenge }` | `{ result: ServerResult, kibble, earnsLeftToday, challenge: Challenge \| null }`, below. A refused test answers 200 with `status: 'refused'` |
| `GET /api/stats?mode&length&punctuation&numbers&range` | | `Stats`, below |
| `GET /api/cats/:id` | | `{ testsTogether, bestTogether }`, 404 for any id the account hasn't met, a malformed one included |
| `GET /api/shop` | | `{ cost: 100, odds: { common, rare, legendary }, left: { common, rare, legendary } }` |
| `POST /api/boxes` | `{ requestId, kind: 'starter' \| 'shop' }` | `{ cat: OwnedCat, kibble, worn }`. 409 `{ error, kibble }` when kibble is short, 409 when no starter box is left or every cat is met |
| `POST /api/gifts/:id/claim` | `{}` | `{ gift: Gift, kibble }`, the same again for a gift already claimed. 404 for a gift that isn't the account's own or one to everyone since it was made, and 400 for an id that isn't a positive `integer` |
| `POST /api/challenges` | `{ clientId, words, speeds }` | `{ id }`, a link for one of the account's saved tests. Until someone answers it, asking again gives the same one with a new week. 404 when the account has no such test, and 400 when the words don't fit its kind or the speeds aren't one for each second |
| `GET /api/challenges` | | `ChallengeLists` |
| `GET /api/challenges/:id` | | `Challenge`, signed out too. 404 for an unknown or malformed id and for an unanswered rematch between two other players, and 401 for an unanswered rematch opened signed out |
| `PUT /api/challenges/:id/seen` | `{}` | 204. 404 when it isn't news for the account, as `seen` in the table has it, and 400 for a malformed id |
| `PUT /api/me/worn` | `{ catId }` | 204, 404 when not owned |
| `PUT /api/me/profile` | `{ catId }` | 204, 404 when not owned |
| `PUT /api/me/out` | `{ out: string[] }`, eight at most, each once, seat order | 204, 404 when one isn't owned |
| `PUT /api/me/challenge-name` | `{ name }`, 1 to 24 characters once tidied | 204, and other players see it at once, on old challenges too. 400 for one that isn't a name, like a link, markup, an emoji or only spaces |
| `PUT /api/me/settings` | `{ settings: Partial<Record<keyof Settings, value \| null>> }` | 204. A null removes a key |
| `GET /api/account/export` | | the file, below |
| `DELETE /api/account` | `{}` | 204 and clears the cookie. Its sessions, cats, tests, challenges, own gifts and claims go with it |

```ts
type StatsRange = 'today' | '7d' | '30d' | 'all';   // local days in the account's zone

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

A challenge's `words` are the ones its test dealt, exactly its length in a words test and up to 2,600 in a time test, which is more than a minute can deal within the raw speed limit.

A test saves whatever becomes of its `challenge`, which the answer gives back as:

- `done` once answered. An account's first finish counts, so a later one gets that first result back.
- `waiting` for a rematch sent, or for the one already waiting for that player.
- `open` when the other player's rematch came first, for the account to type.
- `taken` or `expired` when it closed meanwhile.
- `own` when the account sent it itself, closed or not.
- `null` without one, when the test was refused, or when the test can't go with it: the challenge is gone, another player's or of another kind, or the rematch follows one that isn't finished.

Unless it was `null`, a retry gets the same status and id again, whatever has been sent or answered since, and `null` once that challenge is gone. The exception is a test that was too late for a link, which hears how the link ended if it got a new week and then an answer. Speeds that aren't one for each second, or words that don't fit the test's kind, answer 400 and save nothing.

On a cat page, `testsTogether` counts tests worn with that cat across every mode, and `bestTogether` is their highest wpm.

## The file

`Download my data` writes `{ format: 'typurr', version: 1, account, tests, cats, kibble, worn, profile, seats, settings, gifts, challenges }`. `account` is `{ sub, name, email, chosenName, timeZone, createdAt }`, with `chosenName` null until the player chooses one, `tests` are the saved tests with their results and `finishedAt`, `cats` are `OwnedCat`s and `seats` lists cat ids in seat order. `gifts` are every gift the account received, oldest given first, each `{ amount, message, givenAt, claimedAt }` with `claimedAt` null while it waits. `challenges` are every challenge it sent, and every one it answered or was sent as a rematch, oldest first, each `{ sent, name, clientId, speeds, createdAt, answered }`. `name` is all it says of the other player, `clientId` is the account's own test in `tests`, and that and its `speeds` are null until it types. The words are left out, since they're random picks from the app's own list, and so is the `id`, which would let anyone with the file open an unused link. Nothing reads a file back in.
