---
name: typing-engine
description: Modes, word generation, the keys and focus rules, and the wpm, raw, accuracy and consistency formulas with the plausibility limits. Read before touching the test, results, stats or the server's checks.
---

# Typing engine

## Modes

Seven tests: time 15, 30 or 60 seconds, or words 10, 25, 50 or 100. A time test ends as its time runs out, and a words test once its last word is typed right or a space follows it. Punctuation and numbers are separate switches, so a personal best belongs to one of 28 combinations. The default test is 15 seconds on a phone and 30 on a desktop. A signed in player's chosen Default test is kept on the account and wins on any device, and a guest types with the device's defaults. English is the only word list (`english`), and every test stores which list it used.

- **Words** come from `lib/words.ts`: 200 common English words drawn at random, never the same word twice in a row. A time test keeps adding words ahead of the caret.
- **Punctuation** capitalizes the first word of each sentence and ends sentences with `.`, `?` or `!`, with the odd `,` inside them. A words test's last word ends its sentence.
- **Numbers** swaps about one word in ten for a number of one to four digits.
- **Picking a test**: the words card's header row holds it. From desktop up that's the length dropdown, one list with Time's 15, 30 and 60 seconds then Words' 10, 25, 50 and 100 words, so one pick sets the mode and length together, and the Punctuation and Numbers checkboxes. A phone's header has one button naming the whole test, like 30 seconds with punctuation, which opens the test sheet: Mode (Time or Words, a new mode starting at 30 seconds or 25 words), the mode's lengths, and the two checkboxes. A pick starts a fresh test at once. A new default test, as a sign in brings, replaces only a test still waiting for its first key, and otherwise the next test follows it. Next test on the results takes the latest choice, and Same words types the same words again in their own combination. While a test is under way the options hide, keeping their place, and the countdown takes their row beside restart. Settings' Default test uses the same length dropdown (`Test/LengthDropdown.tsx`), and the test sheet and the Stats filters build their Mode and length choices from `MODE_OPTIONS` and `lengthOptions(mode)` in `constants/typing.ts`.

## Counting

Characters are compared word by word when the test ends.

- **correct**: typed and right, plus the space after each word typed fully right.
- **incorrect**: typed and wrong.
- **extra**: typed past the end of a word, which stops at 17 letters so a stuck key stays on a 320px phone's line.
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

Each rounds to two decimals, and accuracy is 0 when nothing counts. A last second under 500ms joins the one before, so it can't swing consistency or the chart. A guest's result comes from the client's math and is kept nowhere. Signed in, the result shows at once from the client's math, then the server computes wpm, raw and accuracy as the test saves, and its numbers win. Screens show wpm and raw as whole numbers. Live speed counts a test's first second whole, so its first letters never read as thousands. Results show accuracy and consistency to one decimal, and the stats cards show accuracy to one decimal and consistency whole. `durationMs` counts typing time only, so a pause adds nothing.

## Plausibility (the server refuses a test that fails one)

The client's `isPlausible` runs the same checks first, along with the server schema's own (a length its mode offers, a whole `durationMs`, consistency from 0 to 100), so a test the server would refuse is never sent. A signed in player's refused test shows a line saying it didn't add up and wasn't saved, and a guest's result shows as usual, since it's kept nowhere either way.

- A time test's `durationMs` is within a second of its length. A words test runs between 1 second and an hour.
- wpm is at most 300 and raw at most 500.
- Its counts add up: every count is a whole number at least 0, something was typed, every key's misses are at most its presses, and the presses cover the correct and incorrect characters.

Zod caps every number the server receives, and these checks cap what it computes, so nothing overflows a `numeric(5, 2)` column.

## Keys and focus

- **Reaching the test.** Typing always reaches the test unless an open list has focus or a reveal or a sheet is open. A button, a link or a checkbox with focus keeps Space and Enter, and a letter typed there is still the test's. The first character other than a space starts it. A character no word can hold as one letter (an emoji, a variation selector, a zero width joiner, a combining mark or a control) types nothing, and so does a paste. Every kind of space types a plain one, like the no-break space of Option and Space on a Mac. A browser that translates the page leaves the words as written. It also scrolls to an input as it's typed in, so with a mouse the hidden input goes along with the caret (`useCaret`), a line tall.
- **Backspace** steps back into the word before only when that word holds a mistake, and Ctrl or Alt with it deletes the whole word.
- **Pausing.** A test pauses when the input loses focus or the page goes to the background, which lets go of the input too, so a phone's keyboard stays down until a tap. A character key with no Ctrl, Alt or Meta held resumes it, untyped, and so does any other text that reaches the input, as from an input method or a phone's keyboard, or a click on the words. Mid test a press on the words, restart or the quiet starter boxes leaves focus on the input, so it doesn't pause. What moves as focus goes waits on a timer for the tap that took it to land, or the control under the finger would move first.
- **Left alone.** 10 seconds of a running test without a key ends it unsaved, even when its time has run out too.
- **Tab.** With Quick restart on, Tab restarts from the input, a paused test, results and a test left alone. Otherwise Tab out of a running test pauses it before focus moves, so focus goes on to what the pause shows, like Start over.
- **Enter** starts the next test from results or a test left alone whatever Quick restart says, unless another control has focus.
- **Late taps.** On a touch screen the page drops taps for half a second after a test ends, since a finger still typing would press what was under the keyboard, like Next test or the tab bar.
- **Esc** closes whatever is open first. Otherwise it opens Settings (which asks a guest to sign in), setting aside a test in progress without saving it, and on Settings it goes back.
- **Caps lock.** While it's on, a note says so on the shelf above the words, unless a paused test or one left alone has its own line there. It takes the place of the shelf's words, or on a first visit of the quiet line beside its button, which keep their room unseen. So the words never move, and the starter boxes keep their buttons.
- **Input methods.** A key an input method takes, like the Tab or Enter that picks what it composed or the Esc that drops it, is left to the input method.
