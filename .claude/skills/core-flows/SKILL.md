---
name: core-flows
description: The main flows, from a guest's first test to a deleted account. Read when checking that Typurr still works, like before a release or after a big change.
---

# Core flows

Play each flow in a browser, at a phone's width, a desktop's and past 1920px, with Reduce motion off and on. `.claude/rules/styling.md`, `.claude/rules/responsive.md` and the `pixel-art` skill say how each screen and cat should look and move.

## Setup

Only use a local test database, never a live one: `createdb typurr_check`, then `DATABASE_URL=postgresql://localhost:5432/typurr_check ./launch.sh`, and `dropdb typurr_check` once you're done.

Signing in with Google takes the client README describes. Every other flow plays without it: clear the site's cookies, run this in `psql typurr_check`, paste the line it prints into the browser's console and reload. Do it all again whenever you need to sign in again. The cookies have to go first, since a page can't replace one the server has renewed.

```sql
WITH token(token) AS (SELECT left(concat(gen_random_uuid(), gen_random_uuid()), 43)),
  account AS (INSERT INTO users (google_sub, email) VALUES ('check', 'check@example.com')
    ON CONFLICT (google_sub) DO UPDATE SET email = EXCLUDED.email RETURNING id)
INSERT INTO sessions SELECT sha256(token::bytea), id, now() + '180 days' FROM token, account
RETURNING (SELECT format('document.cookie = "session=%s; path=/"', token) FROM token);
```

For kibble, run `INSERT INTO kibble_gifts (amount) VALUES (500);` in the same `psql`, reload and open the gift. To see a call fail, block it in the browser's devtools, and for a 401 run `DELETE FROM sessions;`.

## A guest

- Any test shows its whole result (wpm, accuracy, raw, the chart, and from desktop up the characters), with nothing sent or kept, unless it's a challenge they sign in to send.
- Three boxes stand on the words card's shelf. Unlock your first cat asks for a sign in, which opens the boxes the account has left.
- Cafe, Shop, Stats, Settings, Account, Challenges, a cat's page and a rematch show the gray room, one line and Continue with Google.

## Tests

- A test starts on the first character other than a space, pauses on blur, resumes on a character key or a click on the words, and ends unsaved after 10 seconds without a key. Tab restarts only with Quick restart on, and Enter starts the next test from results.
- Signed in, a test other than practice saves the moment it ends: the result shows at once and takes the server's numbers, a failed save offers Try again and saves once, on the result or, once Next test or another page takes its place, in the page's message while no test runs, even after its account signs out and back in, and a refused test (10 words in under a second) says it didn't add up.
- Signed in, results show wpm, accuracy, the chart and the kibble line, which names the daily cap from the day's fifth earning test on, and a new best only after a faster test in the same combination.
- Practice these keys, under the letters Stats lists, starts a test of them in the combination picked there. Practice sends nothing and earns nothing, lasts through Tab, Same words and other pages, and ends with Back to normal tests, a reload, a rematch or a sign out. The next normal test saves and earns as before.
- Stats split by the 28 combinations and four ranges. In each, of the letters missed more than once, the five toughest are listed from the first test, and the key map shades them all from the fifth, in three steps of error rate.

## Challenges

Make a link under a result as one account, and open it as a guest or another account.

- Challenge a friend sits under a signed in player's result, but not a guest's, a practice test's, a refused one's, a rematch's or a challenge's own. While the test saves, the panel opens and waits with it. A failed save closes the panel and turns the button off until Try again saves it.
- Its panel shows the name a friend will see and a link, the same one each time it opens until a friend uses it. A link that fails says so with Try again.
- Copy link says Copied. On a phone it's Share link, which opens the system's share menu, and closing that menu does nothing. A phone without one gets Copy link.
- Change turns the name into a field, and Enter, Save, Copy link or closing the panel keeps what's typed. Esc and an empty field keep the old name. An emoji or a link in it is refused, with what was typed still there. An account with no name shows A friend.
- The link's page asks whether you can beat the sender's speed, and the test is their words in their combination. Restarting, a pause and a test left alone all keep the same words.
- Finishing shows who won at once, both sides and both speeds, theirs dashed. Signed in, it saves in one request, kibble and a new best show as on any result, and the score so far shows from the pair's second challenge on. A guest sees the outcome too, with nothing sent.
- Under a guest's, Sign in to show Robin your score sends it as soon as any account signs in, with nothing more to press: from there, the header or another tab, and even after leaving the page while the sign in is still going. A sign in that's cancelled or fails sends nothing and can be tried again. A reload, or leaving before signing in, loses it.
- A new account sees its score was sent before any box opens. The test earned nothing, and Unlock your first cat sits right there. The friend sees that cat from then on.
- Someone who signs in to the account that sent the challenge is told it's their own, and the test still counts.
- Once sent, by a guest who signed in or a player who already was, it says Sent to Robin as Sam, with Change name and Copy link (Share link on a phone) for the same challenge. An account with no name just reads Sent to Robin. Another account signing in, a sign out or opening the result later doesn't show it.
- Change name swaps that line for the name box with nothing moving, and works as it does in the panel. A name that didn't save says so in the line.
- A link that someone else answered, that ran out or whose sender is gone by the time the test saves says so under the card, and the test still counts. So does an account's second finish, which shows the first.
- A save that fails, then goes through from Try again on the result or from the page's message, still answers the challenge, even after signing out and back in. Back while a slow one is on its way waits for it, then shows who won.
- Opened later, a link shows the result to its two players, Someone got here first to anyone else, and This challenge ran out after a week. Until someone answers, it takes its sender to Challenges. An unknown id is the not found page, a rematch opened signed out asks for a sign in, and a failed load offers Try again.
- Challenges, in the account menu, lists the rematches to type (Your turn), then what waits on someone else (Waiting), then the last 50 results (Finished), and hides a part with nothing in it. With none at all it says how to start one, and a failed load offers Try again.
- The menu says Your turn beside Challenges while a rematch waits, and always agrees with the page. One typed on another device, a new one or one that ran out shows in both as the tab comes back after a minute, or once Challenges opens.
- A rematch typed from Challenges is already in Finished on the way back, and Back from a result returns to the same place in the list.
- An unused link says how many days are left, and Less than a day left on its last. Copy link there works like the panel's.
- An answer that comes late never shows on another challenge or to another account.
- Rematch on a result deals new words of the same kind on Type, under Rematch with Sam. It lasts through Tab, a test left alone, Settings and Back, and ends with Not now, a reload or opening a rematch a friend sent. Finishing says Sent to Sam, the next test is a normal one, and the challenge's result then reads Rematch sent.
- The other player's Rematch then opens the one waiting. When they send theirs while yours is being typed, the result says theirs came first with Start, and your test still counts.
- A rematch whose test doesn't save says it isn't sent yet, and Try again on the result or in the page's message sends it, even after signing out and back in. One to a deleted account says it couldn't be sent.
- The sender's next visit says who finished, with See who won, and a rematch says who wants it, with Start. They come one at a time, oldest first, on every page but a challenge's own and Challenges, and stay through a reload until that challenge shows, from the message or its link. Other open tabs drop the message too. One that comes while the challenge panel is open waits until it closes.
- A message for a challenge that ran out or has gone goes once it's pressed, and one whose challenge couldn't be marked as seen comes back on a later visit, with nothing said.

## Kibble and boxes

- Each starter box repaints the page in its cat's look as it opens, the first cat is worn at once, and picking who sits with you ends on the test.
- The first five tests each local day earn 20 kibble, and a test before the first cat earns nothing.
- A gift shows its line from the first cat on, once no other line shows and no test is running, paused or left alone. Open plays the oldest gift's card at once, and each gift plays as its claim goes out. While a card plays, a press shows it whole. Once it has played, or from the start with Reduce motion on, a press opens the next gift, but does nothing until the claim is in. The last flies to the header's kibble, or with Reduce motion on lands there at once. A claim that fails says so with Try again, the gift still the player's.
- A gift pours as its quantity counts up, which Reduce motion shows whole from the start, and clinks as it lands in the header. A box shakes with a rattle until its cat comes out to another sound, fuller for a legendary. A slow box is quiet while it says it's taking its time, and with Reduce motion on only a legendary's box shakes, twice. None of this is heard while Sound is off.
- The shop prints the odds the roll uses, never repeats a cat, shows the balance, with how much more a box takes when kibble is short, and asks Wear this look or Keep Miso's look, naming the worn cat.

## Cats and the account

- The cafe seats eight, choosing who's out keeps the count, and a ninth cat waits for a seat while the bar says how to swap it in.
- Wearing a cat, the profile cat, who's out and a setting apply at once, and go back with a line when the server refuses them or can't be reached, unless a later change to the same thing is still on its way.
- Resetting a group of settings, or undoing that, saves all of it or puts all of it back with a line.
- A 401 on any call after the first load lands signed out with "You were signed out.", or "Your account is gone." after a delete that got no answer, and the result of a test it caught says it wasn't saved instead.
- When the browser has signed in to another account since the page loaded, any change or a download lands on that account's page with "You're signed in to another account now.", with nothing changed on either account and no file saved. To see it, clear the cookies, run the setup's SQL with another `google_sub` and paste its line without reloading.
- Sign out lands on a guest's Type screen, Delete my account on the deleted page with three boxes waiting, and other open tabs sign out too.
- A delete the server refuses with a 4xx, or one pressed offline, says the account wasn't deleted, and after leaving the page asks for the typed word again.
- A delete that gets a 5xx or no answer says we couldn't tell, even after leaving the page and coming back. Try again deletes the account or finds it gone, and Keep my account closes the box once it's sure, up to 30 seconds after the delete. Left alone, the box settles by itself then.
- An account whose `time_zone` Postgres doesn't know, like `US/Pacific-New`, still opens, its day in UTC until a test or a sign in sends a zone Postgres knows.
- Download my data saves the account's file, up to 5 times an hour, and past that says to try again in an hour. Reduce motion and Sound stay on the device.
