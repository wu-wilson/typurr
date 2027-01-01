---
paths:
  - "client/src/store/player.ts"
  - "client/src/types/{player,notice}.ts"
  - "client/src/lib/{account,api,cookieLock,signInWindow,tabs}.ts"
  - "client/public/signed-in.html"
  - "client/src/hooks/use{Challenge,ChangeLine,Download,NameEditor,Onboarding,PageMessage,ShopBox,SignInFlow,TestResult,TypingTest,Wear}.ts"
  - "client/src/constants/config.ts"
  - "client/src/main.tsx"
  - "client/src/components/common/AccountMenu.tsx"
  - "client/src/components/Account/{AccountGone,AccountScreen,DeleteAccount}.tsx"
  - "client/src/components/Notices/copy.tsx"
  - "client/src/components/Results/UnsavedLine.tsx"
  - "client/src/components/Reveal/Reveal.tsx"
  - "client/src/components/Shop/ShopScreen.tsx"
---

# Account Store

`store/player.ts` holds the account, sends everything that changes it and keeps the browser's tabs in step.

## Changes

- Account changes are optimistic. Each is a pure function layered over the last confirmed account, so a failed one rolls back alone.
- A rollback that changes nothing on screen says nothing (`replaced`), as when a later change to the same thing is still on its way.
- `markSeen` stays applied when it fails, so its message comes back only with the next read.
- Changes, the download and reads of `/api/me` run one at a time and in order (`inTurn`), so a read never crosses a change. One still queued at a sign in or out is dropped, or it would carry the next session's cookie.
- An answer that outlives its `session` changes nothing and resolves as `stale`, as does an action made while another tab's sign in is being read. Only a test the server saved still counts, and a box goes again once the same account lands. Its request id lasts until another account or a guest lands, so that never opens a second box.
- `sendTwice` retries a dropped request, so use it only for idempotent ones.
- Only a 4xx proves a change didn't land (`mayHaveLanded`). A 503 can follow a commit, so the other tabs hear about it, as they do when no answer came.
- `isTimeout` takes an `AbortError` too, since Safari gives every timed out request that name, and Firefox does once the body has started.
- A box's cat and all it changed stay off screen (`holdBoxCats`) until the reveal brings the cat out or closes, so nothing under the scrim gives it away.

## Whose it is

- `call` says who's on screen with every request, since the tabs share one cookie. One that reaches another account is a 412: the server refuses a change, and `api` a read's answer (`Account-Sub`).
- A signed in player's read that comes back as a guest's is a 401, since a challenge opens without a session and never says one has ended. An error with no `Account-Sub` stands, since a 503 can come before the session is found.
- A guest's read answered for an account goes again without the cookie, which outlasts a slow or failed sign out. Never sending it would cost everyone who opens a friend's link a second connection.
- `refresh` passes `'anyone'`, since `/api/me` says whose it is and another account can land from that one answer.
- After a 412, read who's signed in before landing anyone (`landWhoIsSignedIn`), or someone signed in would be asked to sign in. It doesn't mean the account is gone, even after a delete that got no answer.
- A test belongs to the account that started it, even if another lands before it ends. One a guest started goes to whoever is signed in as it ends.
- A test that didn't save stays in memory under its account's `sub`, through any sign in or out, until it saves, the server refuses it or that account is deleted.
- `sessionEnded` can't promise anything is safe, since another device may have deleted the account. `accountSwitched` shows however the tab found out, so it says only that what was just done may not have saved.

## Reading it again

- `readWhenDue` reads the account as the tab comes back or takes focus, if it's a minute old or `UNREAD`, as one back from bfcache always is. That's how a friend's rematch reaches the page's message, the menu and the lists.
- Focus waits `PRESS_OVER_MS` first, since the press that brought the window forward may be on a button that a new message would move.
- `land` ends with `readWhenDue`, since another tab may have changed the account while it was being read.
- A failed change is followed by a read once none is pending (`readAfterChanges`), so a run of failures takes one.
- An answer that doesn't add up takes a read too (`changedElsewhere`). So does a test that answers a challenge, since its answer leaves out `challengeTurns`.
- `readNewDay` skips an `UNREAD` account, since a box that failed may still have brought its cat.

## The shared cookie

- The tabs share one cookie, so a sign in holds an exclusive Web Lock (`typurr:cookie`) until it settles. Without it, an answer that clears the cookie could land on the new session.
- Sign outs and deletes take that lock as shared, since they only have to keep clear of a sign in. If it were exclusive, a Try again would fail on another tab's sign out.
- A sign out waits for a sign in to settle. A delete, or a sign out's Try again, fails instead, since waiting would delete or sign out the account being signed in.
- A sign in started in another tab cancels the one waiting here, which holds the lock.
- A sign out tells the tabs at once and again once the cookie is cleared, since one may land a sign in's account in between.
- Another tab can be on a newer client, so check for every kind of message by name, even the last, and ignore the rest.
- The router moves at once (`useTransitions={false}`), so a sign out and its move to Type land in one frame.

## The sign in window

- It opens blank in the press, ahead of the lock, or a pop up blocker stops it.
- A browser that refuses the lock signs in without it. One with no `BroadcastChannel` can't sign in, since `signed-in.html` answers on it.
- `tsc` doesn't check `signed-in.html`, so change it together with `TabEvent` in `lib/tabs.ts` and the `#ok=` that `sign-in.md` describes.
- Its `closed` reads true on some of Google's pages while it's open. So focus coming back to the page stands in for it (`watchFocusDuringSignIn`).

## Deleting

- A delete reads the account first, so one pressed offline or after its session ended is never sent. That's why a 401 after a delete that got no answer (`deleteUnanswered`) means the account is gone.
- A read that finds the account settles such a delete only after `DELETE_OVER_MS`, when it can't still be running. It has to match the server's timeouts, which `database.md` adds up.
- The store takes that read itself, even with an earlier one still on its way, so the box settles alone. Keep my account waits for it outside `inTurn`, so it holds up no change.
- An account made again has the same `sub`. So `follow` lands a guest first after such a delete, and everything that resets when `sub` changes does.
- A delete that went through counts even if another tab signed the account out before its answer came.
- A delete outlives its page, so its progress is in the store (`deletion`). One that surely failed goes with the page, so the next try asks for the typed word again.
