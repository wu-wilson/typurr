---
name: economy
description: How kibble is earned, given and spent, and what boxes hold. Read before changing any of it.
---

# Economy

The server decides everything, from `server/src/constants.ts`, and `schema.sql` checks the slots and seats. On the client, `constants/economy.ts` repeats the few numbers its code uses, `types/cat.ts` lists the starter slots and `cafeLayout.ts` has a spot for each seat (`CAFE_SPOTS`) and each starter box (`BOX_SPOTS`). Screens also spell out the first five tests (`ShopOffer`, `AboutSections` and `Results/kibble.ts`) and the three starter boxes (`Welcome`, `Halfway`, `ShopScreen`, `CafeEmpty` and `AccountGone`). Change them together.

| Constant | Value |
|---|---|
| Kibble a test earns | 20 |
| Tests that earn a day | 5 |
| A box | 100 |
| Starter boxes | 3 |
| Seats in the cafe | 8 |
| Odds | common 70, rare 25, legendary 5 |

## Earning

- A test takes the lowest free earning slot of its local day's five. Once they're gone it saves and earns nothing.
- Nothing earns before the account wears a cat, which it does from its first one on. The client marks such a test (`beforeFirstCat`) so its result can say why.
- `tests_earn_date_earn_slot_check` keeps an earning day within a day of UTC's, so changing time zones gains a day or two of kibble at most over an account's life.

## Gifts

There's no admin screen. Typurr's owner gives kibble by inserting a row in production's database, with an amount from 1 to 10000 and an optional message of up to 200 characters:

```sql
INSERT INTO kibble_gifts (user_id, amount, message) VALUES (12, 100, 'Thanks for the bug report');   -- one account
INSERT INTO kibble_gifts (amount) VALUES (50);                                                      -- no user_id: every account made by now
```

A gift counts once it's claimed. Until then it can be deleted, but not after, since its kibble may be spent.

## The balance

`countKibble` counts it from the rows each time, and it's never stored, so it can't drift from them: 20 for each earning test, plus the gifts claimed, less 100 for each cat with no starter slot. It can't go below 0, since a box only opens when the balance covers it.

## Boxes

- The starter boxes are free and hold, in order, a common cat with a light look, a common one with a dark look, and a rare. The first cat is worn at once.
- Once every cat that fits a starter box is met, it holds another of its rarity, or else any unmet cat.
- A shop box rolls a rarity, then a cat of it the account hasn't met. A rarity that's all met shares its odds among the rest in proportion.
- The shop prints exactly the odds the roll uses, which is why `oddsFor` rounds them to whole percentages that add up to 100.
