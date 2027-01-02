---
name: core-flows
description: A release checklist, from a guest's first test to a deleted account, with what should happen at each step. Read when checking that Typurr still works, like before a release or after a big change.
---

# Core flows

Play each flow at a phone's width, a desktop's and past 1920px, with Reduce motion off and on. The `styling` and `responsive` rules and the `pixel-art` skill say how it should look and move.

## Setup

Only use a local test database, never a live one. Run `createdb typurr_check`, then `DATABASE_URL=postgresql://localhost:5432/typurr_check ./launch.sh`, and `dropdb typurr_check` once you're done.

Signing in with Google for real needs the Google OAuth client that README sets up. Everywhere else, sign in by hand:

1. Clear the site's cookies, since a page can't replace one the server has renewed.
2. Run this in `psql typurr_check`. Change `check` for another account.
3. Paste the line it prints into the browser's console, then reload.

```sql
WITH token(token) AS (SELECT left(concat(gen_random_uuid(), gen_random_uuid()), 43)),
  account AS (INSERT INTO users (google_sub, email) VALUES ('check', 'check@example.com')
    ON CONFLICT (google_sub) DO UPDATE SET email = EXCLUDED.email RETURNING id)
INSERT INTO sessions SELECT sha256(token::bytea), id, now() + '180 days' FROM token, account
RETURNING (SELECT format('document.cookie = "session=%s; path=/"', token) FROM token);
```

To sign in without a reload, as Google's window does, paste this with the same `google_sub` instead of reloading:

```js
new BroadcastChannel('typurr').postMessage({ kind: 'signInDone', sub: 'check' });
```

| For | Do this |
|---|---|
| Kibble | Once the account has a cat, run `INSERT INTO kibble_gifts (amount) VALUES (500);`, reload and open the gift. |
| A failed call | Block its URL in the browser's devtools. |
| A 401 | Run `DELETE FROM sessions;`. |
| Another account in the same page | Sign in by hand with another `google_sub`, but stop before the reload. |
| A challenge that ran out | Run `UPDATE challenges SET created_at = created_at - interval '8 days' WHERE answered_at IS NULL;`. |

## A guest

- Finish a test. The whole result shows, and nothing is sent or kept.
- Open Cafe, a cat's page, Shop, Stats, Settings, Account and Challenges. Each shows one line and Continue with Google.
- Press Unlock your first cat. It asks for a sign in. Sign in without a reload, and the first box opens.
- Press Continue with Google and sign in for real. The window closes, and the page lands on your account.

## Tests

- Type a space, then a letter. The test starts on the letter.
- Click away mid-test, then press a letter or click the words. It pauses, then goes on.
- Stop typing for 10 seconds. The test ends unsaved.
- Press Tab mid-test with Quick restart on, then off. It restarts only when on. Enter starts the next test from a result either way.
- Finish a test signed in. The result shows at once, and New best only after a faster test in the same combination.
- Block `/api/tests` and finish one. Try again shows on the result, or in the page's message after Next test, and saves it once.
- Do that again, but sign out and back in without a reload before Try again. It still saves once.
- Pick 10 words and, before typing, paste `document.execCommand('insertText', false, document.querySelector('#typing-words').textContent)` into the console. The result says it didn't add up.

## Stats and practice

- Switch the combination and the range. Every number follows.
- Miss a few letters twice. Up to five are listed from the first test, and the key map shades from the fifth in that combination.
- Press Practice these keys. The test deals those letters, earns nothing and never reaches Stats. Tab, Same words and other pages keep it going.
- Press Back to normal tests. The next test saves and earns again.

## Kibble and boxes

Sign in as a new account, and go in order.

1. Finish a test. It saves but earns nothing, since there's no cat yet.
2. Open the three starter boxes. Each repaints the page in its cat's look, the first cat is worn at once, and picking who sits with you ends on the test.
3. Finish a test. It earns 20 kibble, and the shop says how much more a box takes.
4. Finish five more. The first four earn 20 each. The line names the daily limit on the fourth, and the last earns nothing.
5. Buy a box. It holds a cat you haven't met, and offers to wear the new look or keep yours.
6. Add two gifts, block `/api/gifts` and press Open. The gift is still yours, with Try again.
7. Unblock it and press Try again. They play oldest first, and a press shows a card whole, then moves on. The last flies to the header's kibble.
8. Buy a box and open another gift with Sound on, then again with it off. They're heard, then silent.

## Cats and settings

- Buy boxes until you have nine cats, then choose who's out. The cafe seats eight, and the ninth waits until you untick one.
- Wear a cat, then change the profile cat, who's out and a setting. Each shows at once. With `/api/me` blocked, each goes back with a line that says so.
- Press Reset test settings, then Undo. All of them change, or with `/api/me` blocked, none do.
- Change Reduce motion and Sound, then sign out. Both stay on this device.

## Challenges

Use two browser profiles, signed in as Robin and Sam.

1. As Robin, finish a test and press Challenge a friend. The panel shows the same link each time it opens. Copy link says Copied, and on a phone Share link opens the share menu.
2. Press Change, type Robin and close the panel. The name stays. An emoji is refused, with what you typed still there.
3. As Sam, open the link. It asks if you can beat Robin's speed. A restart, a pause or a test left alone keeps the same words.
4. Finish. It shows who won, both sides and both speeds, and says Sent to Robin. Use Change name, and it says as Sam too.
5. As Robin, reload. A message says Sam finished. See who won opens the result, and the message doesn't come back.
6. Press Rematch. It deals new words of the same kind. Tab and other pages keep the rematch, with new words each time. Finish, and it says Sent to Sam. The next test is a normal one.
7. As Sam, reload. A message says Robin wants a rematch, and the account menu says Your turn. Press Start and finish. The result adds the score so far.
8. Press Rematch as both, then finish as both. The second is told the other's came first, with Start, and their test still counts.

Open Challenges along the way. Each one sits under Your turn, Waiting or Finished, in step with the menu, and an unused link shows its days left.

Then try what can go wrong:

- Finish a link as a guest. Who won shows, with nothing sent. Sign in without a reload, and the score goes by itself, before a new account's boxes open.
- Do that again, but press Continue with Google and don't finish. Nothing is sent, and it can be tried again.
- Open one link as two other accounts, then finish both. The second is told someone got here first, and their test still counts.
- Block `/api/tests` and finish a challenge, then a rematch. Each says it isn't sent yet, and Try again sends it.
- Open a used link as someone else, one that ran out and a made up one. Each page says which it is.
- Open your own unused link, then a rematch while signed out. The first goes to Challenges, and the second asks for a sign in.
- Press Not now on a rematch, or reload. It's gone, and nothing is sent.

## Sessions and failures

- Block `/api/stats`, `/api/shop`, `/api/cats` and `/api/challenges` in turn. Stats, Shop, a cat's page and Challenges each say so, with Try again.
- Cause a 401, then change something or go Back to a friend's challenge. The page lands signed out and says so. A test that meets one says it wasn't saved.
- Sign in as another account in the same page, then open Stats, change something or press Download my data. It lands on that account and says so, with nothing changed on either and no file saved.

## Leaving

Keep a second tab open for these. It signs out with the first.

- Press Download my data six times. Five files save, and the sixth says to try again in an hour.
- Sign out. It lands on Type as a guest.
- Delete the account offline. It says it wasn't deleted, and asks for the typed word again once you've left the page.
- Block `/api/account` and delete it. It says we couldn't tell, even after you leave the page and come back. Keep my account closes the box within about 30 seconds.
- Delete it for real. The deleted page shows, with three boxes waiting.
