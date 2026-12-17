---
name: economy
description: Earning, the balance, the starter boxes, and the shop's odds and roll. Read before changing anything that gives or spends kibble.
---

# Economy

The economy runs only on the server, for signed in players. A guest's tests earn nothing and aren't kept. The numbers live in `server/src/constants.ts`, and the client mirrors the few it shows in `client/src/constants/economy.ts`. Keep them in step.

| Constant | Value |
|---|---|
| Kibble a test earns | 20 |
| Tests that earn a day | 5 |
| A box | 100 |
| Starter boxes | 3 |
| Seats in the cafe | 8 |
| Odds | common 70, rare 25, legendary 5 |

## Earning

A test saves the moment it ends, under the account's lock, so two tests saving at once each get their own slot. It earns 20 kibble in the lowest free slot of its local day's five, once the account wears a cat, which it does from its first cat on. The local day is the server's finish time in the account's time zone, which sign in and every test update, so the day resets at local midnight. A test finished before the first cat saves but earns nothing, and the client's result marks it (`beforeFirstCat`) so it can say why. An earning day must sit within a day of UTC, so changing time zones can't earn more than a day or two of extra kibble over an account's life.

## The balance

The balance is counted, never stored: 20 for each test with an earning slot, less 100 for each cat with no starter slot. Both counts read from indexes, so the balance can't drift from the rows it comes from. A test's save and a box both answer with the balance after them, which the client shows as it is.

## Boxes

- **Starter boxes** are free and take the lowest free starter slot, holding, in order, a common with a light look, a common with a dark look, and a rare. When every cat that fits is met, the roll falls back to any unmet cat of that rarity, then any unmet cat. The first cat ever met is worn at once.
- **The shop** rolls a rarity at the odds that apply, then an unmet cat of that rarity. Once a rarity is all met, its share is split among the rest in proportion, rounded to whole percentages that add up to 100. The shop prints exactly the odds the roll uses. A box never holds a cat you already have.
- **Opening a box** locks the user row, returns the same cat for a repeated idempotency key, checks the balance or a free starter slot, rolls, inserts the cat, wears it if nothing is worn, and seats it in the lowest free seat when one is free. A shop cat costs 100 because the balance counts it. Too little kibble, no starter box left, or every cat met answers 409, and only the first carries the balance.
