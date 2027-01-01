---
paths:
  - "client/src/components/{Challenge,Challenges}/*.{ts,tsx}"
  - "client/src/components/Results/{ChallengeButton,ChallengePanel,NameBox,ResultAnnouncer,ResultLayout,Results}.tsx"
  - "client/src/components/Notices/*.tsx"
  - "client/src/components/Test/{TestPage,TestScreen}.tsx"
  - "client/src/components/Test/run.ts"
  - "client/src/hooks/use{Challenge,ChallengeLink,ChallengeLists,ChallengeNews,NameEditor,PageMessage,Rematch,ResultView,ShareLink,TestKind,TestResult,TypingTest}.ts"
  - "client/src/store/{player,test}.ts"
  - "client/src/lib/format.ts"
  - "client/src/constants/config.ts"
  - "client/src/types/challenge.ts"
---

# Challenges

How the client keeps, loads and shows a challenge. The `typing-engine` skill has the rules of the game.

## State

- A rematch waiting to be typed is in `store/test.ts` under the `sub` that asked for it.
- Once typed, a challenge or a rematch belongs to its run, then to its `TestResult`. Work out what the result says of it from there (`outcomeOf`, `rematchNews`), since the store drops a rematch as its test ends.
- Only `TestPage` calls `useResultView`, for both the announcer and the result. It remembers whether the typist had cats left, which a second call that mounts after they sign out would get wrong.
- Of the tests a guest finishes, only a challenge is ever sent. It goes to the account that lands while its result is up, or after that if the sign in had already started (`signInSettled`).
- `ChallengeScreen` reads the challenge again for whoever lands, and shows that answer only until a test starts (`insteadOfReady`), so it never replaces one or its result.

## Loading

- `GET /api/challenges/:id` answers an ended session as a guest. So a signed in player told `taken` has `/api/me` read first. Only a 401 or a 412 matters there, so that read takes no turn behind a slow change.
- `useChallenge` waits for its own answer still on its way (`answerSettled`), so Back during a slow save shows what came of it, and reads again once an unsaved one saves (`answerUnsaved`). It waits for no other change, since one could be stuck.
- `useChallengeLists` follows `challengeNews`, a new array with each read of the account, so its lists are never the older of the two. They set the menu's count as they land (`countTurns`), so both agree.
- Move a challenge that closes to Finished in the kept lists (`moveOnceClosed`), or Back shows it where it was.
- The panel asks for its link each time it opens, before Share can be pressed, since a friend may have used the last one.

## Names and links

- `useNameEditor` has the same limit as the server, so change it with the two checks that `challenge-input.md` names.
- `maxLength` stops a name, since cutting it in `onChange` would move the caret and break what an input method is composing. It counts an astral character twice and the server once, so `useNameEditor` adds one back for each.
- An input method can run past `maxLength`, so `keep` cuts the name too, its accents composed first as the server counts them.
- Anything that closes the name's field keeps what was typed, apart from Esc. One typed before another account lands goes to neither.
- Firefox drops a `select-all` selection on a double click, so the panel's link selects itself again.

## News

- News comes oldest first, after a notice and unsaved tests and before gifts (`usePageMessage`). It waits out a test that's paused or left alone, as gifts do.
- A challenge's page shows no news, so the next one never takes the player from the one they opened. Challenges shows none either, since its lists already tell it (`PAGES_WITH_NEWS`).
- A result's message leaves out the rematch its strip already offers (`toldId`).
- Mark news seen (`useMarkSeen`) once its challenge has shown in a visible tab or turned out to be gone, never from its message or a failed load. The answer's `unseen` covers one the account hasn't heard of yet.
- News that comes while the panel is open waits (`useHoldNews`), since its message would move the panel. It waits `PRESS_OVER_MS` more, so the press that closed the panel still lands.
- News is read out once (`readOnce`), since another page or a new test brings the same message back. Other messages reuse a key or change while they're up, so they can't be.
