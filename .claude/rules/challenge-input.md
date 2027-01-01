---
paths:
  - "server/src/lib/challengeInput.ts"
  - "server/src/lib/shownName.ts"
  - "server/src/schemas/challengeBody.ts"
  - "server/src/schemas/challengeNameBody.ts"
  - "server/src/schemas/testBody.ts"
  - "client/src/lib/words.ts"
---

# Challenge Input

Another player sees a challenge's words and its maker's name, so both are held to strict patterns.

## Words and speeds

- The server takes only words that `client/src/lib/words.ts` can make. Change both checks with it: `WordSchema` in `challengeBody.ts`, and `wordsFit` in `challengeInput.ts` for what Punctuation and Numbers allow.
- A rematch whose words fail either one is a 400, and its test isn't saved.
- The speeds only draw the chart, so they're kept as sent, one for each second of the test. Each is the wpm so far, so when dictation puts a phrase in at once, a whole test's characters can count in its first second. `MAX_SPEED` is that for the longest time test at the top wpm, and its second of slack leaves room for a word typed and then cleared.

## Names

- A chosen name takes letters, marks and numbers of any script, spaces, apostrophes, hyphens and the dots names use. It never takes a dot that could make a link, an emoji or a character nobody can see.
- Until there's one, players see the first word of the name from Google. That can be a full name, so the word ends wherever a surname could start: at a space, a middle dot (Korean keyboards type a letter for it), or a dot before a letter with no capital, like 李 or झा.
- That also cuts initials in those scripts to the first one, which a player can change.
- The first word passes the chosen name's pattern, so it can be saved back as it is.
- Cap the input before tidying it, since normalizing a long run of marks is slow.
- A name's 24 characters are code points, as the table's check counts them, and not JavaScript's `length`. That check, `shownName.ts` and the client's `useNameEditor.ts` have to agree.
