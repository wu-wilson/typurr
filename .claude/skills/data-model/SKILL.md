---
name: data-model
description: What the tables hold, and the JSON contract for every endpoint. Read before writing server queries or client calls.
---

# Data model and API contract

## Tables

`schema.sql` has the columns, keys and checks. This is what it can't say.

| Table | What to know |
|---|---|
| `cats` | The seeded cats. Their names, art and colors ship with the client |
| `users` | `google_sub`, `email` and `name` are Google's, refreshed at each sign in. `settings` holds only the keys a player chose, and a NULL `profile_cat_id` means the worn cat |
| `user_cats` | The cats an account has. `starter_slot` is NULL for a shop cat, `out_slot` is NULL for one at home, and `request_id` is the box's idempotency key |
| `tests` | `client_id` is the idempotency key. `earn_date` and `earn_slot` are NULL for a test that earned nothing |
| `kibble_gifts` | Kibble given by hand. The `economy` skill has how, and who one with no `user_id` reaches |
| `kibble_gift_claims` | The gifts an account claimed. `gift_id` has no cascade, and an account's delete still works because its claims go in the same statement |
| `challenges` | One test's words, sent to one other player. The cats, results and kind of test live in `tests`, so deleting either account deletes the challenge. The check on `id` repeats `lib/challengeId.ts` |

A challenge is in one of three states:

| State | Columns set | Limit |
|---|---|---|
| Open link | no opponent | One a test (`challenges_open_link_idx`). Asking again starts its week over |
| Open rematch | `opponent_id` | One a pair, whoever sent it (`challenges_open_rematch_idx`). An expired one keeps its place until the next replaces it |
| Answered | every opponent column and `answered_at` | A test answers one at most |

- An answered challenge was a rematch if its `created_at` is the challenger's test's `finished_at`, since the two save in one transaction. A link's is later.
- An open one expires after `CHALLENGE_DAYS` (7). `challenges_in_time_check` has the same week, and `ChallengePanel` and `ChallengeState` spell it out, so change them together.
- `seen` is for the player it's news to: a rematch's opponent, then the challenger once it's answered. So an answer sets it back to false.

## Shapes

A cat's id is its lowercase name (`miso`). `clientId` and `requestId` are UUIDs the browser makes as idempotency keys. Times are ISO 8601 in UTC, and dates `YYYY-MM-DD`.

```ts
type Mode = 'time' | 'words';            // time: 15, 30, 60 seconds. words: 10, 25, 50, 100
type KeyCounts = Record<string, [number, number]>;   // { "e": [presses, misses] }, by the printable ASCII character expected

interface TestInput {
  clientId: string;
  mode: Mode; length: number; punctuation: boolean; numbers: boolean;
  wordList: 'english';
  durationMs: number;                     // without pauses
  correctChars: number; incorrectChars: number; extraChars: number; missedChars: number;
  consistency: number;                    // 0 to 100
  keyCounts: KeyCounts;
}

interface OwnedCat { id: string; metAt: string; starterSlot: 1 | 2 | 3 | null; out: number | null }   // out: seat 1 to 8

interface Settings {
  defaultTest: { mode: Mode; length: number };
  quickRestart: 'tab' | 'off';
  caret: 'line' | 'block' | 'under';
  timeLeft: 'number' | 'bar' | 'off';
  liveSpeed: boolean;
  textSize: 's' | 'm' | 'l';
}

interface Best { mode: Mode; length: number; punctuation: boolean; numbers: boolean; wpm: number }

interface Gift { id: number; amount: number; message: string | null }

interface ChallengeNews {                 // finished: theirs was answered. rematch: one waits for them
  id: string; kind: 'finished' | 'rematch'; name: string | null;
}

interface Me {
  sub: string; name: string | null; email: string;   // name: Google's given_name, or its name
  challengeName: string | null;           // what other players see: the name chosen, or the first word of Google's
  kibble: number;
  cats: OwnedCat[];                       // oldest first
  worn: string | null; profile: string | null;
  settings: Partial<Settings>;
  startersLeft: number;                   // 3 minus those opened, kept for a tab on an older client
  earnsLeftToday: number;                 // 0 to 5, for the local day
  bests: Best[];                          // one per combination with a test
  testCount: number; timeTypedMs: number;
  gifts: Gift[];                          // unclaimed, oldest first
  challengeNews: ChallengeNews[];         // the latest 20 not seen, oldest first
  challengeTurns: number;                 // open rematches for them to type, seen or not, 50 at most
}

interface TestKind { mode: Mode; length: number; punctuation: boolean; numbers: boolean }

interface Side {                          // one player's half of a challenge
  name: string | null;                    // their challengeName, all another player is ever told
  catId: string | null;                   // the cat worn for that test, or the one worn now
  wpm: number;                            // whole, and the higher one wins
  accuracy: number;
  speeds: number[];                       // the wpm so far at each second, whole, and in the thousands after a burst
}

type Challenge =
  | { status: 'open'; id: string; kind: TestKind; words: string[]; rematch: boolean; them: Side }   // for the visitor to type
  | { status: 'waiting'; id: string }     // the visitor's own, not answered yet
  | { status: 'done'; id: string; kind: TestKind; you: Side; them: Side;   // answered, for its two players
      unseen: boolean;                                       // true until the challenger opens it, never for the other player
      wins: { you: number; them: number } | null;            // between the two up to this one, null on their first
      rematch: { id: string; turn: 'you' | 'them' } | null } // the one open between them now, and who types it
  | { status: 'taken' | 'expired'; id: string; name: string | null; catId: string | null };   // the challenger's name and cat. taken: answered by someone else

type SettledChallenge = Challenge | { status: 'own'; id: string };

type ChallengeAnswer =                    // saved with the test typed for it
  | { id: string; speeds: number[] }      // answers a challenge
  | { rematchOf: string; words: string[]; speeds: number[] };   // sends the other player of a finished one a rematch

interface ListedChallenge {               // name and catId are the other player's, as in a Side
  id: string; name: string | null; catId: string | null;
}

interface ChallengeLists {                // each newest first, 50 at most
  yourTurn: ListedChallenge[];            // open rematches for them to type
  waiting: (ListedChallenge & {           // their own open ones
    rematch: boolean;                     // false for a link, which has no name or cat yet
    expiresAt: string;
  })[];
  finished: (ListedChallenge & { wpm: { you: number; them: number } })[];   // whole, as in a Side
}

interface ServerResult {
  status: 'saved' | 'duplicate';          // duplicate is the first result again
  wpm: number; raw: number; accuracy: number;
  earnSlot: number | null;                // 1 to 5, null when it earned nothing
  best: boolean;                          // never for a combination's first test
}

type StatsRange = 'today' | '7d' | '30d' | 'all';   // local days

interface Stats {                         // one combination, within the range
  testCount: number;
  counts: Record<StatsRange, number>;     // tests in every range
  best: { wpm: number; finishedAt: string; catId: string | null } | null;
  last10: { wpm: number; accuracy: number; consistency: number } | null;   // means
  previous10Wpm: number | null;           // the mean of up to 10 tests before those
  recent: { wpm: number; raw: number }[];   // the range's last 50 (RECENT_TESTS and the client's CHART_TESTS), oldest first
  keys: KeyCounts;
}
```

## Errors

Every error body has an `error` string.

| Status | Means |
|---|---|
| 400 | The body isn't valid JSON, the input fails its schema, a test isn't plausible, or words or speeds don't fit their test |
| 401 | No session, or its account is gone. Sign in, sign out and opening a challenge's link work without one |
| 412 | The body's `sub` names another account than the session's, and nothing changed |
| 413 | The body is over 100 KB |
| 429 | Over a rate limit |
| 503 | Postgres is out of reach, or a statement timed out |

Every tab shares one cookie, so a change can carry `sub`, the `Me.sub` it's meant for, in case another tab has just switched accounts. A mismatch isn't a 401, which the client takes as its session ending. Without a `sub`, a change applies to the session's account, so a tab still running an older client keeps working.

An answer made with a session names its account in the `Account-Sub` header, since a read has no body to carry a `sub` and an account's id doesn't belong in a URL. The client only shows an answer to whoever it was made for, so losing the header would sign players out.

## Endpoints

| Method and path | Body | Answers |
|---|---|---|
| `GET /` | | `{ status: 'ok' }` |
| `GET /api/auth/google/start?tz=` | | A 302 to Google's sign in. With sign in off or over the rate limit, a 303 straight back to `signed-in.html#error` |
| `GET /api/auth/google/callback?code&state` | | Google's answer. Signs in and sets the session cookie, then a 303 to the app's `signed-in.html#ok=` and the account's `sub`, or `#error` on any failure |
| `POST /api/auth/sign-out` | `{}` | 204 and clears the cookie, even with no session |
| `GET /api/me` | | `Me` |
| `POST /api/tests` | `{ test: TestInput, timeZone, challenge?: ChallengeAnswer }` | `{ result: ServerResult, kibble, earnsLeftToday, challenge: SettledChallenge \| null }`, below |
| `GET /api/stats?mode&length&punctuation&numbers&range` | | `Stats` |
| `GET /api/cats/:id` | | `{ testsTogether, bestTogether }`: the tests worn with that cat in every mode, and their highest wpm or null. 404 for any id the account hasn't met, a malformed one included |
| `GET /api/shop` | | `{ cost: 100, odds: { common, rare, legendary } }` |
| `POST /api/boxes` | `{ requestId, kind: 'starter' \| 'shop' }` | `{ cat: OwnedCat, kibble, worn }`. 409 `{ error, kibble }` when kibble is short, 409 when no starter box is left or every cat is met |
| `POST /api/gifts/:id/claim` | `{}` | `{ gift: Gift, kibble }`, the same again for a gift already claimed. 404 for a gift that isn't the account's own or one to everyone since it was made |
| `POST /api/challenges` | `{ clientId, words, speeds }` | `{ id }`, a link for one of the account's saved tests. Until someone answers it, asking again gives the same one with a new week. 404 when the account has no such test, and 400 when the words don't fit its kind or the speeds aren't one for each second |
| `GET /api/challenges` | | `ChallengeLists` |
| `GET /api/challenges/:id` | | `Challenge`, signed out too. 404 for an unknown or malformed id and for an unanswered rematch between two other players, and 401 for an unanswered rematch opened signed out |
| `PUT /api/challenges/:id/seen` | `{}` | 204, seen already or not. 404 when the news isn't for this account |
| `PUT /api/me/worn` | `{ catId }` | 204, 404 when not owned |
| `PUT /api/me/profile` | `{ catId }` | 204, 404 when not owned |
| `PUT /api/me/out` | `{ out: string[] }`, eight at most, each once, seat order | 204, 404 when one isn't owned |
| `PUT /api/me/challenge-name` | `{ name }`, 1 to 24 characters once tidied | 204, and other players see it at once, on old challenges too. 400 for one that isn't a name, like a link, markup, an emoji or only spaces |
| `PUT /api/me/settings` | `{ settings: Partial<Record<keyof Settings, value \| null>> }` | 204. A null removes a key |
| `GET /api/account/export` | | `AccountFile`, below |
| `DELETE /api/account` | `{}` | 204 and clears the cookie. Its sessions, cats, tests, challenges, own gifts and claims go with it |

### A test typed for a challenge

`words` is every word the test dealt. In a words test that's exactly its length. In a time test it's at most 2,600, more than anyone can get through in a minute. Words that don't fit the test's kind, or speeds that aren't one for each second, answer 400 and save nothing, like a test that isn't plausible.

Otherwise the test saves whatever becomes of its `challenge`, and the answer says which:

| `challenge` | When |
|---|---|
| `done` | It's answered. A player's later finish gets their first one back |
| `waiting` | The rematch is sent, or one of theirs was already waiting for that player |
| `open` | The other player's rematch came first, so it's theirs to type |
| `taken`, `expired` | It closed meanwhile |
| `own` | They sent it themselves, closed or not |
| `null` | There was none, or it can't go with that challenge: gone, another player's, of another kind, or a rematch of one that isn't finished |

Unless the first answer was `null`, a retry gets the same status and id, or `null` once the challenge is gone. Only a test too late for a link can hear something new, once that link gets a new week and then an answer.

### The download

`AccountFile` (`services/account.ts`) is everything the account has, and nothing reads one back in. Another player shows only as a `name`. A challenge leaves out its words, which are random picks, and its `id`, which would let anyone with the file open an unused link.
