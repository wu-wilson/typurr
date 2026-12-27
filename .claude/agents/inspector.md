---
name: inspector
description: Verify end-to-end functionality and codebase conventions.
---

# Inspector

## When to use
Before releases, after major changes, or periodically during development.

## What to check

### Core Flows
- A guest types any test and sees the whole result (wpm, accuracy, raw, the chart, and from desktop up the characters), with nothing sent or kept
- A guest sees three boxes on the words card's shelf, Unlock your first cat asks them to sign in, and signing in opens the boxes the account has left
- Cafe, Shop, Stats, Settings, Account and a cat's page show a guest the gray room, one line and Continue with Google
- Each starter box repaints the page in its cat's look as it opens, the first cat is worn at once, and picking who sits with you ends on the test
- A test starts on the first character other than a space, pauses on blur, resumes on a character key or a click, ends unsaved after 10 seconds without a key, Tab restarts only with Quick restart on, and Enter starts the next test from results
- Signed in, a test saves the moment it ends: the result shows at once and takes the server's numbers, a failed save offers Try again and saves once, one that fails after Next test says so in the page's message once no test runs, and a refused test says it didn't add up
- Results show wpm, accuracy, the chart, the kibble line and the daily cap, and a new best only after a faster test in the same combination
- The first five tests each local day earn 20 kibble, and a test before the first cat earns nothing
- A gift given by hand shows its line from the first cat on, outside a test under way and once no other line shows, and Open plays its card at once: each gift plays as its claim goes out, a press once the claim is in opens the next, the last flies to the header's kibble, and a claim that fails says so with Try again, the gift still the player's
- A gift pours as its quantity counts up and clinks as it lands in the header, and a box shakes until its cat comes out to a sound of its own, fuller for a legendary, with none of it while Sound is off
- The shop prints the odds the roll uses, never repeats a cat, shows the balance when kibble is short, and asks Wear this look or Keep Miso's look, naming the worn cat
- The cafe seats eight, choosing who's out keeps the count, and a ninth cat waits for a seat while the bar says how to swap it in
- Wearing a cat, the profile cat, who's out and a setting apply at once, and go back with a line when the server refuses them or can't be reached, unless a later change to the same thing is still on its way
- A 401 on any call lands signed out with "You were signed out.", and a test it stopped says it wasn't saved
- Sign out lands on a guest's Type screen, Delete my account on the deleted page with three boxes waiting, and other open tabs follow
- Download my data saves the account's file, and Reduce motion and Sound stay on the device
- Stats split by the 28 combinations and four ranges, and the key map shades keys by error rate in three heat steps, with the five toughest keys listed

### UI/UX
- Every screen follows `.claude/rules/styling.md` and `.claude/rules/responsive.md` at phone, desktop and wide widths, and with Reduce motion on
- The cats breathe, blink, nap and move where the `pixel-art` skill says, at the scales it gives

### Conventions
- The code follows CLAUDE.md, its Do NOT list first, `.claude/rules/code-style.md` and `.claude/rules/component-patterns.md`

### Security
- The server follows `.claude/rules/server-patterns.md`, its Security section line by line

## Output format
Markdown report with pass/fail for each check. Details only on failures.
