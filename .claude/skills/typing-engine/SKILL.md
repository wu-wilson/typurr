---
name: typing-engine
description: Modes, words, practice, challenges, rematches, counting, the speed formulas with the plausibility limits, and the keys and focus rules. Read before touching the test, its results, stats or the server's checks.
---

# Typing engine

## Modes

| Mode | Lengths | Ends |
|---|---|---|
| Time | 15, 30 or 60 seconds | as its time runs out |
| Words | 10, 25, 50 or 100 words | once the last word is typed right, or a space follows it |

- Punctuation and Numbers are separate switches, which makes 28 combinations, each with its own best.
- The default test is 15 seconds on a phone and 30 on a desktop, unless the account has one picked in Settings.
- A new default, as a sign in brings, replaces only a test still waiting for its first key. Otherwise the next test follows it.
- Next test takes the latest pick, and Same words keeps its own combination.

## Words

- `lib/words.ts` deals 1,000 common English words at random, never the same one twice in a row.
- A new word is lowercase a to z and spelled the US way. No names, short forms or fragments, and nothing crude, violent or grim, even beside another word.
- Every letter is in at least 41 of them, so each key gets practice. Keep it that way.

## Practice

Practice these keys, on Stats, starts a test of the letters listed there.

- It's never saved, so it earns nothing and changes no best, stat or key map. Whether a test is practice belongs to its run (`practiceLetters`), not the store.
- It lasts through Tab, Enter, Same words, a new length and other pages.
- Back to normal tests, a reload, a sign out, a rematch or a test started from an empty chart on Stats ends it, even midway.
- Ordinary words come in between (`KEEP_ORDINARY_CHANCE`), or one letter would bring back the same few words.
- The rest lean toward the letters that have come up least, so each comes up as often in the long run. `TURN_SPREAD` adds chance, or the letters would take turns in order.

## Challenges

A challenge (`/c/:id`) is one player's finished test for another to beat, with the same words and combination. It takes one answer, within a week, and otherwise saves and earns like any test.

- The higher whole wpm wins and equal ones tie, whatever the decimals say.
- Only the first finish counts, so a restart, a pause or a test left alone keeps the same words, and the result has no Same words.
- Nothing shows the other player's pace during the test.
- A time test can outrun the challenge's words, so more follow on from the last one. No word repeats and no sentence is cut short.

## Rematches

Rematch deals new words of the finished challenge's kind, on Type. Whoever presses it types first, and finishing sends it to the other player.

- Until it's typed it sits beside practice in `store/test.ts`, and starting either one ends the other.
- It lasts through Tab, a test left alone, Back and other pages, with new words each time.
- Not now, a reload, a friend's rematch opening, Next test on a challenge's result, a test started from Stats or `deletion` turning `gone` ends it.
- One finish uses it up, unless the test didn't add up. Next test then goes back to the player's own kind, while Same words is a normal test and makes the rematch's kind their pick.
- It belongs to the account that pressed Rematch. A test under way when that account signs out still sends it, once it saves.
- Two players have one open rematch at most. If the friend's is already waiting, Rematch opens it, and if theirs gets in first, yours still counts as a normal test.

## Counting

`countChars` compares what was typed word by word.

| Count | What it holds |
|---|---|
| correct | typed right, plus the space after each word typed fully right |
| incorrect | typed wrong |
| extra | typed past the end of a word, which stops at 17 letters so a stuck key fits a 320px phone's line |
| missed | never typed, in a word the player moved past |

- `keyCounts` holds `[presses, misses]` under the character the test expected, which the key map shades by.
- A space that skips the rest of a word is a miss on the first letter it skipped. Extra letters and backspaces don't count.

## Formulas

The client's `lib/typing.ts` shows a result at once, then the server's `lib/typing.ts` works it out again as the test saves, and its numbers win. Keep the two in step.

```
minutes     = durationMs / 60000, pauses left out
wpm         = correctChars / 5 / minutes
raw         = (correctChars + incorrectChars + extraChars) / 5 / minutes
accuracy    = 100 × correctChars / (correctChars + incorrectChars + extraChars + missedChars)
consistency = max(0, 100 × (1 − stddev / mean)) over the per second raw speed, client only
```

- Each rounds to two decimals. Accuracy is 0 when nothing counts, and consistency when the mean is 0.
- A last part under half a second joins the second before it (`speedPoints`). That makes `Math.round(durationMs / 1000)` speeds, the number a challenge has to send (`speedsFit`).
- Live speed counts the first second whole, or the first letters would read as thousands.

## Plausibility

The server refuses a test that breaks one of these. The client's `isPlausible` checks only what its own engine can break, a words test's `durationMs` and the speeds, so such a test is never sent.

| What | Limit |
|---|---|
| A time test's `durationMs` | within a second of its length |
| A words test's `durationMs` | 1 second to an hour |
| wpm | 300 at most |
| raw | 500 at most |
| The counts | whole numbers from 0, with something typed |
| `keyCounts` | no key has more misses than presses, and the presses cover the correct and incorrect characters |

The limits are in `constants.ts` on the server, and the client's `constants/typing.ts` has the ones it uses. `schema.sql` checks the lengths and top speeds too, and `WORDS_TEST_TIME` says how long each words test takes, so change a limit everywhere it's set. A challenge's `MAX_SPEED` follows the top wpm and the longest time test, and has to fit a `smallint`. It covers a words test only because 100 words can't hold as many characters, so check it before adding a longer one.

## Keys and focus

### Typing

- A letter reaches the test even from a focused link, button or checkbox, which keeps only Space, Enter and Tab. An open list, the challenge panel, a sheet or a reveal keeps every key (`reachesPage`).
- The first character other than a space starts the test.
- Every kind of space types a plain one, like the no-break space of Option and Space on a Mac.
- A paste types nothing. Neither does a control character, a combining mark, or a character longer than one UTF-16 unit, like most emoji.
- Letters go at the word's end wherever the caret is, since a swipe along a phone's space bar moves it.
- Backspace steps back only into a word with a mistake in it. With Ctrl or Alt it clears the whole word.
- A key an input method takes is left to it (`isInputMethodKey`), like the Tab or Enter that picks a word or the Esc that drops it.
- The caps lock note hides the shelf's text but keeps its room, so the words never move.

### Pausing

- A test pauses on blur and when the page goes to the background. The background blurs the input too, so a phone's keyboard stays down until a tap.
- A character key, text from an input method or a phone's keyboard, or a click on the words resumes it. What was typed to resume it is dropped.
- Whatever moves as the input loses focus waits on a timer, so the tap that took focus lands first.
- 10 seconds without a key ends a running test unsaved, even if its time ran out meanwhile.

### Shortcuts

| Key | What it does |
|---|---|
| Tab | With Quick restart on, restarts from the input, a pause, a result or a test left alone, unless a control has focus. With it off, pauses a running test before focus moves, so focus can land on Start over. |
| Enter | Starts the next test from a result or a test left alone, unless a control has focus. |
| Esc | Closes whatever opened last. With nothing open it goes to Settings, dropping a test in progress, and from Settings it goes back. |

### Late presses

- On a touch screen, clicks are dropped for half a second after a test ends, since a finger still typing would press Next test or the tab bar.
- After practice or a rematch ends, a mouse's clicks are dropped too. The starter boxes can appear right under the press, and an opened box can't be undone.
