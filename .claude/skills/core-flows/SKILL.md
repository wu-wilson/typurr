---
name: core-flows
description: The flows that have to keep working, from a guest's first test to a deleted account, and a test account to play them with. Read whenever you check that Typurr still works, like before a release or after a big change.
---

# Core flows

Play each flow in a browser, at a phone's width, a desktop's and past 1920px, and with Reduce motion on. `.claude/rules/styling.md`, `responsive.md` and the `pixel-art` skill say how each screen and cat should look.

## Setup

Use a database of its own, since `launch.sh` defaults to `typurr`: `createdb typurr_check`, then `DATABASE_URL=postgresql://localhost:5432/typurr_check ./launch.sh`. README has what Google sign in needs. Without it, add an account, then run `document.cookie = 'session=' + 'a'.repeat(43)` in the browser's console and reload.

```sql
WITH account AS (INSERT INTO users (google_sub, email) VALUES ('check', 'check@example.com') RETURNING id)
INSERT INTO sessions SELECT sha256(repeat('a', 43)::bytea), id, now() + interval '1 day' FROM account;
```

The `economy` skill has how to give kibble. To see a call fail, block it in the browser's devtools, and for a 401 delete the session's row.

## A guest

- Any test shows its whole result (wpm, accuracy, raw, the chart, and from desktop up the characters), with nothing sent or kept.
- Three boxes stand on the words card's shelf. Unlock your first cat asks for a sign in, which opens the boxes the account has left.
- Cafe, Shop, Stats, Settings, Account and a cat's page show the gray room, one line and Continue with Google.

## Tests

- A test starts on the first character other than a space, pauses on blur, resumes on a character key or a click on the words, and ends unsaved after 10 seconds without a key. Tab restarts only with Quick restart on, and Enter starts the next test from results.
- Signed in, a test saves the moment it ends: the result shows at once and takes the server's numbers, a failed save offers Try again and saves once, one that fails after Next test says so in the page's message once no test runs, and a refused test (10 words in under a second) says it didn't add up.
- Results show wpm, accuracy, the chart, the kibble line and the daily cap, and a new best only after a faster test in the same combination.
- Stats split by the 28 combinations and four ranges. Of the letters missed more than once, the five toughest are listed from the first test, and the key map shades them all from the fifth, in three steps of error rate.

## Kibble and boxes

- Each starter box repaints the page in its cat's look as it opens, the first cat is worn at once, and picking who sits with you ends on the test.
- The first five tests each local day earn 20 kibble, and a test before the first cat earns nothing.
- A gift shows its line from the first cat on, once no other line shows and no test is running, paused or left alone. Open plays its card at once, as its claim goes out. A press shows the whole card, and another, once the claim is in, the next gift. The last flies to the header's kibble. A claim that fails says so with Try again, the gift still the player's.
- A gift pours as its quantity counts up and clinks as it lands in the header. A box shakes until its cat comes out to another sound, fuller for a legendary. None of it sounds while Sound is off.
- The shop prints the odds the roll uses, never repeats a cat, says how much more a box takes when kibble is short, and asks Wear this look or Keep Miso's look, naming the worn cat.

## Cats and the account

- The cafe seats eight, choosing who's out keeps the count, and a ninth cat waits for a seat while the bar says how to swap it in.
- Wearing a cat, the profile cat, who's out and a setting apply at once, and go back with a line when the server refuses them or can't be reached, unless a later change to the same thing is still on its way.
- A 401 on any call after the first load lands signed out with "You were signed out.", and a test it caught says it wasn't saved instead.
- Sign out lands on a guest's Type screen, Delete my account on the deleted page with three boxes waiting, and other open tabs sign out too.
- Download my data saves the account's file, and Reduce motion and Sound stay on the device.
