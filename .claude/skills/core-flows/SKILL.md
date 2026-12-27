---
name: core-flows
description: The main flows, from a guest's first test to a deleted account. Read when checking that Typurr still works, like before a release or after a big change.
---

# Core flows

Play each flow at a phone's width, a desktop's and past 1920px, and with Reduce motion on. `.claude/rules` and the `pixel-art` skill say how it looks.

## Setup

Only use a local test database, never a live one: `createdb typurr_check`, then `DATABASE_URL=postgresql://localhost:5432/typurr_check ./launch.sh`. Without README's Google client, run this in `psql typurr_check`, paste what it prints into the browser's console and reload.

```sql
WITH token(token) AS (SELECT left(concat(gen_random_uuid(), gen_random_uuid()), 43)),
  account AS (INSERT INTO users (google_sub, email) VALUES ('check', 'check@example.com') RETURNING id)
INSERT INTO sessions SELECT sha256(token::bytea), id, now() + '1 day' FROM token, account
RETURNING (SELECT format('document.cookie = "session=%s"', token) FROM token);
```

The `economy` skill has how to give kibble. To see a call fail, block it in devtools, and for a 401 delete the session.

## A guest

- Any test shows its whole result (wpm, accuracy, raw, the chart, and from desktop up the characters), with nothing sent or kept.
- Three boxes stand on the words card's shelf. Unlock your first cat asks for a sign in, which opens the boxes the account has left.
- Cafe, Shop, Stats, Settings, Account and a cat's page show the gray room, one line and Continue with Google.

## Tests

- A test starts on the first character other than a space, pauses on blur, resumes on a character key or a click on the words, and ends unsaved after 10 seconds without a key. Tab restarts only with Quick restart on, and Enter starts the next test from results.
- Signed in, a test saves the moment it ends: the result shows at once and takes the server's numbers, a failed save offers Try again and saves once, one that fails after Next test says so in the page's message once no test runs, and a refused test (10 words in under a second) says it didn't add up.
- A new best shows only after a faster test in the same combination.
- Stats split by the 28 combinations and four ranges. Of the letters missed more than once, the five toughest are listed from the first test, and the key map shades all from the fifth, in three steps of error rate.

## Kibble and boxes

- Each starter box repaints the page in its cat's look as it opens, the first cat is worn at once, and picking who sits with you ends on the test.
- The first five tests each local day earn 20 kibble, results show it and the cap, and a test before the first cat earns nothing.
- A gift shows its line from the first cat on, once no other line shows and no test is running, paused or left alone. Open plays its card at once, as its claim goes out. A press shows the whole card, and another, once the claim is in, the next gift. The last flies to the header's kibble. A claim that fails says so with Try again, the gift still the player's.
- Only with Sound on, a gift pours as its quantity counts up and clinks as it lands in the header, and a box rattles until its cat comes out to another sound, fuller for a legendary.
- The shop prints the odds the roll uses, never repeats a cat, says how much more a box takes when kibble is short, and asks Wear this look or Keep Miso's look, naming the worn cat.

## Cats and the account

- The cafe seats eight, choosing who's out keeps the count, and a ninth cat waits for a seat while the bar says how to swap it in.
- Wearing a cat, the profile cat, who's out and a setting apply at once, and go back with a line when the server refuses or can't be reached, unless a later change to the same thing is still on its way.
- A 401 on any call after the first load lands signed out with "You were signed out.", and a test it caught says it wasn't saved instead.
- Sign out lands on a guest's Type screen, Delete my account on the deleted page with three boxes waiting, and other tabs sign out too.
- An account whose `time_zone` Postgres doesn't know, like `US/Pacific-New`, still opens, its day in UTC until a test or sign in sends the device's.
- Download my data saves the account's file, and Reduce motion and Sound stay on the device.
