---
name: typing-engine
description: Modes, word generation, practice, challenges, rematches, the keys and focus rules, and the wpm, raw, accuracy and consistency formulas with the plausibility limits. Read before touching the test, results, stats or the server's checks.
---

# Typing engine

## Modes

Seven tests: time 15, 30 or 60 seconds, or words 10, 25, 50 or 100. A time test ends as its time runs out, and a words test once its last word is typed right or a space follows it. Punctuation and numbers are separate switches, so a personal best belongs to one of 28 combinations. The default test is 15 seconds on a phone and 30 on a desktop. A signed in player's chosen Default test is kept on the account and wins on any device, and a guest types with the device's defaults. English is the only word list (`english`), and every test stores which list it used.

- **Words** come from `lib/words.ts`: 1,000 common English words drawn at random, never the same word twice in a row. Every letter is in at least 41 of them, so tests practice every key. Each is lowercase a to z and spelled the US way, never a name, a short form or a fragment, and suits a cozy game even beside any other, so nothing crude, violent or grim. The longest has 11 letters, the most the server takes in a challenge (`schemas/challengeBody.ts`). A time test keeps adding words ahead of the caret.
- **Punctuation** capitalizes the first word of each sentence and ends sentences with `.`, `?` or `!`, with the odd `,` inside them. A words test's last word ends its sentence.
- **Numbers** swaps about one word in ten for a number of one to four digits.
- **Picking a test**: the words card's header row holds it. From desktop up that's the length dropdown, one list with Time's 15, 30 and 60 seconds then Words' 10, 25, 50 and 100 words, so one pick sets the mode and length together, and the Punctuation and Numbers checkboxes. A phone's header has one button naming the whole test, like 30 seconds with punctuation, which opens the test sheet: Mode (Time or Words, a new mode starting at 30 seconds or 25 words), the mode's lengths, and the two checkboxes. A pick starts a fresh test at once. A new default test, as a sign in brings, replaces only a test still waiting for its first key, and otherwise the next test follows it. Next test on the results takes the latest choice, and Same words types the same words again in their own combination. While a test is under way the options hide, keeping their place, and the countdown takes their row beside restart. Settings' Default test uses the same length dropdown (`common/LengthDropdown.tsx`), and the test sheet and the Stats filters build their Mode and length choices from `MODE_OPTIONS` (`constants/typing.ts`) and `lengthOptions(mode)` (`common/lengthOptions.ts`).

## Practice

Practice these keys, under the letters Stats lists, starts a test of those letters in the combination picked there.

- **Words.** Ordinary words, with none of the letters, come in between, so one letter doesn't bring back the same few words. Each turn draws a word from the whole list and keeps an ordinary one half the time (`KEEP_ORDINARY_CHANCE`), so there are fewer of them when the letters are common. All the rest have a practiced letter and lean toward the ones that have come up least, so over a long run each letter comes up as often as the others: `question` counts for its e as well as its q. Chance (`TURN_SPREAD`) keeps the letters from taking turns in order, and those words skip the last five dealt (`RECENT_WORDS`). Punctuation and Numbers work as in any test.
- **Never saved.** Whether a test is practice belongs to its run (`practiceLetters` in `Test/run.ts`), whatever the store says by the time it ends. Its result has a `practice` status in place of a save, so nothing is sent, and it earns no kibble and changes no best, stat or key map.
- **How long it lasts.** The letters sit in `store/test.ts` beside the picks, so practice goes on through Tab, Enter, Same words, a new length and visits to other pages. Back to normal tests, a reload, the end of the account's session, a rematch or a test started from an empty chart on Stats ends it, and a practice test under way gives way to a normal one.
- **On screen.** Practicing and the letters take the shelf above the words, in place of the starter boxes, and go quiet or out of the way when those would. The result has Practice again for Next test, says practice isn't saved where the kibble line goes, and never names a new best.

## Challenges

A challenge's page (`/c/:id`) is a normal test of its own words and kind, saved like any other with its answer beside it.

- **Words.** The run (`challengeRun`) starts from the challenge's words. A time test deals more once the friend runs past them, going on from the last one, so no word repeats and a sentence isn't cut short.
- **One finish.** Restarting, however it's done, types the same words again, and a pause or a test left alone works as in any test, since only the first finish counts. Next test on the result goes to a normal test on Type, and there's no Same words.
- **On screen.** Can you beat Robin's 72 wpm? and the sender's cat take the shelf above the words, in place of the starter boxes, and go quiet or out of the way when those would. The kind shows as plain words where the options go, since it can't change. Nothing shows the other player's pace. The result has Rematch where Same words would go, once the server has said who won and only for the two players. When the other's rematch is already waiting it opens that one, and while yours waits for them it reads Rematch sent.
- **Who won.** The higher whole wpm wins and equal ones tie, whatever the decimals say.

## Rematches

Rematch deals new words of the finished challenge's kind on Type. Whoever presses it types first, and their test takes the rematch to the other player's account.

- **How long it lasts.** It sits in `store/test.ts` where practice does, and starting either one ends the other. So it goes on through Tab, a test left alone, Back and visits to other pages, each time with new words. Not now, a reload, opening a rematch a friend sent and Next test on a challenge's result end it.
- **One finish.** It leaves the store as its test ends, so Next test goes back to the player's own kind. Same words types the same words as a normal test and picks their kind, so the options on show are the ones a change starts from. Only a test that didn't add up leaves it there.
- **Whose it is.** It names the account that pressed Rematch, and no other account or guest sees it. A test under way when that account signs out still goes with the rematch, once it saves.
- **On screen.** Rematch with Sam and Not now take the shelf above the words, in place of the starter boxes, and the kind shows as plain words, as on a challenge. The result is a normal one with a strip that says where the rematch is: on its way, sent, still waiting for the test to save, or not sent. When the other player's came first the test still counts, and Start opens theirs.

## Counting

Characters are compared word by word when the test ends.

- **correct**: typed and right, plus the space after each word typed fully right.
- **incorrect**: typed and wrong.
- **extra**: typed past the end of a word, up to 17 letters in all so a stuck key fits a 320px phone's line.
- **missed**: never typed in a word the player moved past.

`keyCounts` record each press under the character the test expected there, as `[presses, misses]`, so the stats keyboard can shade each key by its error rate. A space that skips the rest of a word is a miss on the first letter it skipped, and neither an extra letter nor a backspace counts.

## Formulas (keep the client's `lib/typing.ts` and the server's `lib/typing.ts` in step)

```
minutes     = durationMs / 60000
wpm         = correctChars / 5 / minutes
raw         = (correctChars + incorrectChars + extraChars) / 5 / minutes
accuracy    = 100 × correctChars / (correctChars + incorrectChars + extraChars + missedChars)
consistency = max(0, 100 × (1 − stddev / mean)) over the per second raw speed, 0 when the mean is 0
```

Each rounds to two decimals, and accuracy is 0 when nothing counts. Signed in, the result shows at once from the client's math, then the server computes wpm, raw and accuracy as the test saves, and its numbers win. Screens show wpm and raw as whole numbers. Live speed counts a test's first second whole, so its first letters never read as thousands. Results show accuracy and consistency to one decimal, and the stats cards show accuracy to one decimal and consistency whole. `durationMs` counts typing time only, so a pause adds nothing.

## Plausibility (the server refuses a test that fails one)

The client's `isPlausible` runs the same checks first, along with the server schema's own (a length its mode offers, a whole `durationMs`, consistency from 0 to 100), so a test the server would refuse is never sent. A signed in player's refused test shows a line saying it didn't add up and wasn't saved, and a guest's result shows as usual, since it's kept nowhere either way, though a challenge's says it can't be sent.

- A time test's `durationMs` is within a second of its length. A words test runs between 1 second and an hour.
- wpm is at most 300 and raw at most 500.
- Its counts add up: every count is a whole number at least 0, something was typed, every key's misses are at most its presses, and the presses cover the correct and incorrect characters.

Zod caps every number the server receives, and these checks cap what it computes, so nothing overflows a `numeric(5, 2)` column.

## Keys and focus

- **Reaching the test.** Typing always reaches the test unless an open list or the challenge panel has focus or a reveal or a sheet is open. A button, a link or a checkbox with focus keeps Space and Enter, and a letter typed there is still the test's. The first character other than a space starts it. A character no word can hold as one letter (an emoji, a variation selector, a zero width joiner, a combining mark or a control) types nothing, and so does a paste. Every kind of space types a plain one, like the no-break space of Option and Space on a Mac. Each letter goes at the word's end, even after a swipe along a phone's space bar moves the caret. A browser that translates the page leaves the words as written.
- **Backspace** steps back into the word before only when that word holds a mistake, and Ctrl or Alt with it deletes the whole word.
- **Pausing.** A test pauses when the input loses focus or the page goes to the background, which lets go of the input too, so a phone's keyboard stays down until a tap. A character key with no Ctrl, Alt or Meta held resumes it, untyped, and so does any other text that reaches the input, as from an input method or a phone's keyboard, or a click on the words. What moves as focus goes waits on a timer, so the tap that took it lands first.
- **Left alone.** 10 seconds of a running test without a key ends it unsaved, even when its time has run out too.
- **Tab.** With Quick restart on, Tab restarts from the input, a paused test, results and a test left alone. Otherwise Tab out of a running test pauses it before focus moves, so focus goes on to what the pause shows, like Start over.
- **Enter** starts the next test from results or a test left alone whatever Quick restart says, unless another control has focus.
- **Late taps.** On a touch screen the page drops taps for half a second after a test ends, since a finger still typing would press what was under the keyboard, like Next test or the tab bar. It drops clicks for as long after practice or a rematch ends, a mouse's too, since the starter boxes can come back right under Back to normal tests or Not now, and an opened box can't be undone.
- **Esc** closes whatever is open first. Otherwise it opens Settings (which asks a guest to sign in), setting aside a test in progress without saving it, and on Settings it goes back.
- **Caps lock.** While it's on, a note says so on the shelf above the words, unless a paused test or one left alone has its own line there. It takes the place of the shelf's words, or on a first visit of the quiet line beside its button, which keep their room unseen. So the words never move, and the starter boxes keep their buttons.
- **Input methods.** A key an input method takes, like the Tab or Enter that picks what it composed or the Esc that drops it, is left to the input method.
