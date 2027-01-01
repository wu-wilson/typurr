---
paths:
  - "client/src/components/{Challenge,Challenges}/*.{ts,tsx}"
  - "client/src/components/Results/{ChallengeButton,ChallengePanel,NameBox,ResultAnnouncer,ResultLayout,Results}.tsx"
  - "client/src/components/Notices/*.tsx"
  - "client/src/components/Test/{TestPage,TestScreen}.tsx"
  - "client/src/components/Test/run.ts"
  - "client/src/hooks/use{Challenge,ChallengeLink,ChallengeLists,ChallengeNews,NameEditor,PageMessage,Rematch,ShareLink,TestKind,TestResult,TypingTest}.ts"
  - "client/src/store/{player,test}.ts"
  - "client/src/lib/format.ts"
  - "client/src/constants/config.ts"
  - "client/src/types/challenge.ts"
---

# Challenges

How the client keeps, loads and shows a challenge. The `typing-engine` skill has the rules of the game.

## State

- A rematch waiting to be typed is in `store/test.ts` under the `sub` that asked for it. Read it through `useRematch`, so no other account or guest sees it.
- Once typed, a challenge or a rematch belongs to its run, then to its `TestResult`. Work out what the result says of it from there (`outcomeOf`, `rematchNews`), never from the store.
- A guest's finished challenge is the only test of theirs that's ever sent. It goes to the account that lands while its result is up, or after that if the sign in had already started (`signInSettled`).
- `ChallengeScreen` reads the challenge again for whoever lands, and shows that answer only while no test is under way (`insteadOfReady`).

## Loading

- `GET /api/challenges/:id` answers an ended session as a guest. So a signed in player told `taken` has `/api/me` read first. Only a 401 matters there, so that read takes no turn behind a slow change.
- `useChallenge` waits for its own answer still on its way (`answerSettled`), so Back during a slow save shows what came of it. It waits for no other change, since one could be stuck.
- `useChallengeLists` follows `challengeNews`, a new array with each read of the account, so its lists are never the older of the two. They set the menu's count as they land (`countTurns`), so both agree.
- Move a challenge that closes to Finished in the kept lists (`moveOnceClosed`), or Back shows it where it was.
- The panel asks for its link each time it opens, since a friend may have used the last one.

## Names and links

- Another player's name goes in as text through `FriendName`, whose `bdi` keeps a right to left name from reordering the sentence. Use `shownName` where only a string fits, like a label.
- A name stops at 24 characters in `useNameEditor`, the server's `shownName.ts` and `schema.sql`, so change all three.
- `maxLength` stops it, since cutting in `onChange` would move the caret and break what an input method is composing. It counts UTF-16 units and the server code points, so `useNameEditor` adds back one for each astral character.
- An input method can run past `maxLength`, so `keep` cuts the name too, its accents composed first as the server counts them.
- Anything that closes the name's field keeps what was typed, apart from Esc.
- Safari copies a link or opens the share menu only straight from a press. So the link is there before it, and `useShareLink` awaits nothing first.
- Firefox drops a `select-all` selection on a double click, so the panel's link selects itself again.

## News

- A challenge's page and Challenges show no news (`PAGES_WITH_NEWS`), so the next one never takes the player from the one they opened. A result's message leaves out the rematch its strip already offers (`toldId`).
- Mark news seen (`useMarkSeen`) once its challenge has shown in a visible tab or turned out to be gone, never from its message or a failed load. The answer's `unseen` covers one the account hasn't heard of yet.
- News that comes while the panel is open waits (`useHoldNews`), since its message would move the panel. It waits `PRESS_OVER_MS` more, so the press that closed the panel still lands.
- News is read out once (`readOnce`), since another page or a new test brings the same message back. Other messages reuse a key or change while they're up, so they can't be.
