---
paths:
  - "client/src/**/*.tsx"
  - "client/src/**/*.ts"
  - "client/public/signed-in.html"
---

# Component Patterns

## File Structure

1. Imports
2. Types, constants, helpers and subcomponents (each subcomponent's Props interface right above it, or an inline type for a prop or two)
3. Props interface
4. Component

What every screen writes alike, like a speed or a count, goes in `lib` (`lib/format.ts`).

## State

- `useState` is for local UI state, like a picked chart point, and for what a data hook has loaded. Derive the rest from the store and props.
- Never keep a ref just so an effect, its cleanup or what it sets up can read the latest props or state. `useEffectEvent` does that. A ref can still hold one for a press or a request to read, to be current before the next render, or to compare with a later one.
- Memoize only when a dependency array, a `memo` component or a ref needs the same value, or the work is costly.
- `usePlayer` (`store/player.ts`) is the one copy of the account, and a guest gets the same shape, empty. Read each field through a narrow selector of its own (`usePlayer((state) => state.kibble)`), or several as one object through `useShallow`.
- Only the store's actions change the account, and only the store imports `api()`. Hooks read the account's other data through `readAccount(path)`, so a 401 from either lands signed out with the `sessionEnded` notice, or `accountGone` after a delete that got no answer. A guest reads a challenge through it too, where a 401 is only the page's to answer, with a sign in page. An ended session gets no 401 there, only a guest's answer, so a signed in player told a challenge is taken has `/api/me` read before the page says so. Only its 401 counts, so that read takes no turn among the changes.
- `wear`, `setProfile`, `setOut`, `setSettings` and `setChallengeName` show at once, laid over the account the server last confirmed, so one that fails takes back only itself. If that changes nothing on screen, as when a later change has already replaced it, no line says so. `markSeen` is laid over it too, but one that fails stays and says nothing, so its message comes back with the next read.
- The account on screen leaves out a box's cat and all it changed (`holdBoxCats`) until the reveal brings the cat out (`showBoxCat`) or closes, so nothing under the scrim shows the cat first.
- A signed in page with state of its own renders keyed by `sub` (`<StatsPage key={sub} />`), so another account, signed in from another tab, gets it fresh. A delete outlives its page, so its progress stays in the store (`deletion`).
- A challenge's page is keyed by its id alone, since a test under way or its result outlives a sign in or out. The challenge is read again for whoever lands, and that answer takes the page only while no test is under way (`insteadOfReady`), so an account never sees another's.
- A challenge or a rematch being typed belongs to its run (`Test/run.ts`), and the one being saved to the test's result. What the page shows of it is worked out from that result (`Challenge/outcome.ts`): the browser's numbers until the save answers, then the server's, and what the strip under it says (`AnswerNote`). `Challenge/rematchNews.ts` does the same for a rematch's strip.
- A rematch waiting to be typed stays in `store/test.ts` under the `sub` that asked for it. Read it through `useRematch`, so no other account or guest sees it. It goes with its test as that ends, or once a friend's rematch opens, since two can't both be open between the same two players. A sign out never takes it from a test under way.
- A store that a few components share lives beside its hook and starts over when `sub` changes, like `useCafeView`.
- `App` shows no route until `GET /api/me` says who's here, so a signed in player never sees a guest's page flash by.
- The router moves at once (`useTransitions={false}`), so signing out and its move to Type land in one frame.
- The server keeps the seats in the order the cafe draws them, so a cat sent home gives its seat up through `seatsWithout` or `seatsSwapped` (`Room/cafeLayout.ts`). The `pixel-art` skill says who moves.
- To keep tiles still, the cafe's grid sorts only as it opens or a cat is met, and its Out filter goes on showing a cat just sent home.

## Requests, tabs and sign in

- Whatever changes the account, the download and reads of `/api/me` go one at a time, in the order they were made, so a read never crosses a change. One made before a sign in or out is dropped, since it would carry the next session's cookie.
- `call` names the account on screen in every change, as `sub`, so one sent after another tab has signed in someone else answers 412 and changes nothing. Neither a queued change nor a resend can name the wrong one, since a tab never sends what was asked before its account changed. Sign out doesn't go through `call` and names none.
- An action that sends later than its press checks that the account is still the one pressed on, as `useWear` does once its wipe starts.
- After a 412 the tab reads who's signed in and lands them, as when it hears of a sign in (`landWhoIsSignedIn`). Landing signed out would show a Sign in to someone who is signed in, and a tab that never hears would stay that way. A 412 says nothing about an earlier delete that got no answer, so it never means the account is gone.
- A download has no body to name the account in, so it's saved only when the file's own `account.sub` is the one on screen. Any other ends as a 412 does.
- `sendTwice` sends a request again when the network drops it, so it's only for one that lands once however often it's sent: a test, a box, a gift, a challenge's link, a change, a sign out, a delete or the read after a sign in.
- An answer that comes after its session ended changes nothing and resolves as `stale`, and so does an action made while another tab's sign in is still being read. Only a test says what became of it: a save the server answered still counts, and any other wasn't saved.
- A test belongs to the account that started it, even when another lands before it ends. One a guest started goes to whoever is signed in as it ends.
- A challenge a guest finished waits for a sign in (`waitsForSignIn`), and no other test of a guest's is ever sent. It saves at once to the account that lands while its result is up, however it signed in, and is that account's from then on. Once the result has gone, only a sign in already under way still sends it.
- Once its result has gone, a test that didn't save stays in the tab's memory beside its account's `sub` and its answer to a challenge or its rematch, through any sign in or out, until it saves, the server refuses it or a tab deletes that account. Read the list through `unsavedHere`, so no other account or guest sees, counts or saves it.
- A delete that went through counts as done even when another tab signed the account out before its answer came.
- A delete reads the account first, so one pressed offline or after its session ended is never sent. That's why a 401 after a delete that got no answer (`deleteUnanswered`) means the account is gone, whichever request gets it.
- Only a 4xx proves a change didn't land (`mayHaveLanded`). The server also answers 503 when it loses Postgres after a commit, so that counts as no answer too.
- A read that finds the account settles such a delete only once it can't still be running. `DELETE_OVER_MS` is twice the server's 5s connect timeout and 10s `statement_timeout`, for the session's query and the delete's. The account is read again once that's up, even with an earlier read still on its way, and Keep my account waits for it. That wait holds up no change or other read.
- Until it's settled, the delete's box says we couldn't tell and stays, even after the player leaves the page. One that surely failed closes with the page, so the next try asks for the typed word.
- Meanwhile a sign in from another tab may have made the account again, with the same `sub`. So `follow` lands a guest first, and everything that starts over when `sub` changes does.
- A test, a box, a gift, a challenge's link, a change or a delete tells the other tabs even when it got no answer or a 5xx, since it may have landed. They read the account again, at once on screen or else as they come back.
- A tab whose own change failed reads the account again too, so one that landed shows even when its answer was lost. It waits until no change is on its way, so a run of failures takes one read.
- A tab that hears while it's still reading an account reads it again once that lands, since the answer may be from before the change. That's why `land` ends with `readWhenDue`.
- A tab also reads the account again as it comes back, or its window takes focus, after a minute unread or a failed change, so a friend's challenge shows to a player who went off to chat with them. Focus waits `PRESS_OVER_MS` first, since the press that brought the window forward may be on a button the message would move. It does the same when Back or Forward restores it from the browser's cache, and when an answer doesn't add up, as after a box on another device. So does a tab that saves a test typed for a challenge, since its answer never says how many rematches still wait (`challengeTurns`).
- The Shop reads it again on a new day (`readNewDay`), but not while a box that failed may still have brought its cat.
- The tabs share the session cookie, so a sign in, a sign out and a delete take turns under a Web Lock (`typurr:cookie`), or an answer that clears the cookie could land on a later sign in. A browser that refuses the lock goes without.
- A sign out waits for another tab's sign in. A delete, or a sign out's Try again, fails instead, since waiting would delete or sign out the account being signed in.
- A sign out tells the tabs at once, then again once the cookie is cleared, since one may have landed a sign in's account meanwhile or still be reading it.
- A sign in started in another tab cancels one still waiting here, which would hold the lock it needs.
- The sign in window opens blank in the press, ahead of the lock, so no pop up blocker stops it.
- `signed-in.html` answers on the tabs' `BroadcastChannel`, so a browser without one can't sign in.
- Focus coming back to the page stands in for the window closing (`watchFocusDuringSignIn`), since on some of Google's pages `closed` reads true while it's open.

## Data loading

- A screen that needs more than the account loads it in a `use*` hook over `readAccount` (`useStats`, `useCatPage`, `useShop`, `useChallenge`, `useChallengeLists`). A read whose session ends goes again once the same account lands, and never settles once another account or a guest does, so the page neither shows the answer nor flashes an error.
- Each loading effect guards against a stale answer: `let cancelled = false`, checked before every `setState`, and `return () => { cancelled = true }`. An answer kept outside React, which the page's key doesn't reset, goes under the `sub` it was asked for (`useStats`, `useChallengeLists`), since another account can land just before the `.then` runs, while the old page is still up and nothing is cancelled.
- The last answer stays while the next one loads, and goes when a load fails, since it may no longer hold. What the change behind a load has already made wrong goes at once, like the shop's count of cats left once a cat is met. A challenge that just closed moves to Finished in the kept lists (`moveOnceClosed`), so coming back never shows it where it was.
- A load that follows the account lists what it follows in its dependencies, like `testCount` and the local day (`useToday`) for stats, or whether an answer to the challenge, or a rematch of it, is still unsaved. A challenge's page also waits for its own answer, or a rematch of it, still on its way (`answerSettled`) before it reads, so Back during a slow save shows what came of it. It waits for no other change, so one that's stuck never holds it up. Challenges follows `challengeNews`, a new array with each read of the account, so its lists are never older than the account. They set the menu's count as they land (`countTurns`), so the two always agree.
- Once a load is slow, Stats' old numbers give way to its loading line, unless they still hold: all time ones for the combination on screen, with no test saved since.
- The challenge panel asks for its link each time it opens, once the test has saved. It gets the same link with a new week, or a new one once a friend has used it.
- `useStats` and `useChallengeLists` keep their answers, since the browser cuts short the scroll Back restores when a page opens shorter than it was left. They go when `sub` changes, or an account deleted and made again, which has the same `sub`, would open on its old numbers. Stats keeps none with no tests, which the account's bests already show.
- On a cat's page the two rows that load hold their place from the start, so Back lands where the page was left. They come last, so a failed load's line takes their place and moves nothing else.
- A `LoadingLine` shows its words only after `LOADING_DELAY_MS`, so a fast load never flashes it. An error shows at once with a way to retry, in words from `toUserMessage`, never a status or a URL.
- One `ErrorBoundary` wraps the routes and resets on every navigation, so a screen that throws keeps its header and any link recovers. The other wraps the whole app, for when the header or the shell throws.
- Both show `Broken`. Any part may be what broke, so it reads no store, router or worn look, its cat is a still image, and both its ways out load the page afresh.

## Screens

- `PageLayout`'s `title` is read aloud when the route changes. From desktop up the Cafe takes the name of the cat whose page is open, so moving between cats is read out too. The browser tab reads Typurr on every screen.
- `PageLayout` opens each screen at its top itself, since one can take another's place with no route change, as when a session ends, and so can each `view` of Type's.
- A route change moves focus to `main`, unless the new screen placed it, and reads out the title. The first screen shown is a page load, even where the launch moves a phone with cats to the cafe, so it does neither.
- A screen that needs an account renders `SignInPage` for a guest. A Sign in elsewhere on a page calls `useUi().openSignIn`, which opens the account menu, and carries `data-sign-in`, so pressing it leaves desktop's open menu open.

## Back and scroll

After a route change, each of these waits for the one before:

1. A new screen's `PageLayout` and `useRouteChange` scroll to the top before paint.
2. `useCafeNav` puts the cafe's scroll and focus back in a microtask, and `SelectBar` comes into view a microtask later.
3. On Back, the browser restores its own scroll.
4. A frame later, a cat's panel (`useOpened`) and what took focus come into view. The panel's effect runs before `useCafeReturn`'s, so its own microtask would come too soon.

- Firefox before 164 restores the scroll without laying out the new page first (Mozilla's bug 2075547). That can cut it short at the height of the page being left, and lets the marks `ScrollMarks` adds under the room push it 12px further down on every Back. So in Firefox `useRouteChange` reads the layout in a microtask, after those marks are drawn and before Firefox restores.
- On a phone a cat's page takes the cafe's place, and Forward opens one with no press. So the cafe keeps its scroll beside its history entry's key as it goes, and the page sets what gets focus back each time it shows (`useCatReturn`).
- Choose who's out on that page opens the cafe in a new entry, so it takes the scroll of the cafe left last (`lastLeft`).
- Forward from that page into the cafe, told from Back by `routerEntryIndex`, restores nothing, so focus goes to `main` and the scroll is the browser's.
- A press on a cat in the room leaves `byRoom` in the state of the entry it opens, so every Back gives focus to the cat in the room and not its tile.

## Focus, Esc and keys

- Anything that opens registers with `useEscape(close, open)`, and the most recent closes first.
- Anything a press outside closes uses `usePressOutside(close, isInside, open)`. The button that opened it counts as inside, or its click would open it again. `Tooltip` has a listener of its own, since a mouse press leaves it open.
- Desktop's account menu, a dropdown's menu and the challenge panel close as focus moves on past them, so none covers what has focus (`useFocusOutside`, or a dropdown's own blur).
- The challenge panel takes focus as it opens and `keepsKeys` counts it as a control, so Enter there never starts the next test.
- Safari copies a link or opens the share menu only straight from a press, so the panel asks for its link as it opens and `useShareLink` runs before anything is awaited.
- Firefox drops a `select-all` selection on a double click, so the panel's link selects itself again.
- Safari never focuses a pressed button, so the account button focuses itself. A press on an open dropdown or a sheet's Done leaves focus where it is, or the dropdown would close and the click open it again, and the account sheet's Done would hide before the click lands.
- Firefox doesn't scroll to a box that takes focus while part of it is in view, so Delete my account also scrolls its box into view there.
- Only the reveals and a phone's `Sheet` are modal. They portal to `document.body` and make the app inert, so neither Tab nor a screen reader wanders under the scrim. `holdAppUnder` lets go only once none is open, as when a sign in from a sheet opens the starter boxes.
- `NameBox` hands focus back to its own button as it closes, or to the one that opened it where it stands in for a line (`openerRef`).
- Two controls that take each other's place in a press check `isSecondPress` (`lib/secondPress.ts`), so the second half of a double click or tap never presses the new one. So does Share link, since its sheet can open right under the finger. Safari doesn't count taps, so on a touch screen the second is one within half a second and 40px of the first. Any other tap counts at once, and a press from a key always does.
- An inert app can't take focus, so `Dropdown` closes its sheet in `flushSync` before it focuses its trigger.
- A layout switch closes an open menu, sheet or dropdown, so none opens again on the way back. `AccountSlot` shows the menu only in the bar it opened in, so the next page's or the other layout's never opens it on the way to closing.
- A control that goes as it's used leaves focus somewhere that stays. Move focus in its press, or once it's gone only while focus has fallen to the page (`isFocusLost`), never from where the player put it. `useRetryFocus` does this for a Try again that a retry takes away.
- Another tab's sign in or out, or a session that ends, swaps the page with no route change, so `useSignInFlow` sends focus that falls with it to `main`.
- Naru's room link is drawn again as Sasu joins him in the bed or leaves it, so `RoomLink` hands its focus on.
- `focusMain` takes its `tabindex` off again as focus leaves or a press lands, so Tab goes on from a click on plain text.
- A layout switch swaps whole controls. `useBarFocus` moves focus that falls with one to the new bars' control for the same thing, a screen places its own, and `App` sends whatever is still lost to `main`. The header's `key` lets its ref see focus go.
- A held Enter or Space presses only what it went down on (`guardHeldKeys`), so a press that hands focus on never presses the control that took it. Components need no guard of their own, but where each arrow press saves or loads a cat, a held arrow moves only one.
- Which keys reach the test is up to `useTestKeys`, and which start the next one from a result or a test left alone to `useNextTestKeys`. The `typing-engine` skill has the rules.

## Sound

- A browser starts audio only in a press, so one that leads to a sound calls `wakeSounds`. The audio session is `ambient`, so on an iPhone sounds follow the silent switch and leave the player's music on.
- `playSound` plays a sound at once or not at all, since nothing depends on it.
- Reduce motion leaves sound alone, since Sound is a setting of its own.

## Messages

- A line says what happened, what's safe and at most one next step, in place, never in a popup or a toast. `sessionEnded` can't say what's safe, since another device may have deleted the account. `accountSwitched` shows whenever another account lands in place of the one on screen, however the tab found out, so it says only that what was just done may not have saved. `accountGone` tells a player who left the Account page before a delete went through, so the deleted page dismisses it.
- Another player's name goes in through `FriendName`, which reads A friend without one and keeps a right to left name from reordering the sentence around it, or `shownName` (`lib/format.ts`) where only a plain string fits, like a label. It's always text, never HTML.
- Render it with `Message` inside a `LiveRegion` that stays mounted, since a screen reader reads only what comes to a region already there. One that comes with its region, or as a reveal lets go of the page, waits `ANNOUNCE_DELAY_MS`. So does news of a challenge, which `NoticeCard` keeps quiet once it's been read, as another page or a new test brings the same one back (`readOnce`). Gifts, unsaved tests and notices share keys or change while they're up, so they're never kept quiet.
- A line that a press brings up can land past a short window's end or under a phone's tab bar, so its region takes `useIntoView`'s ref, which leaves the page alone once the player has scrolled on.
- `GiftReveal` keeps `announced` as state, set in an effect. Working it out in render looks simpler, but it reads the gift out before focus moves to the hint rather than after, and reads out a gift that never opened once that gift leaves the account.
- The store raises a notice as a kind, never a sentence, and `Notices/copy.tsx` holds the words.
- A page shows one message at a time (`usePageMessage`): a notice, then tests still unsaved once their result has gone, then a challenge someone finished or a rematch they want, oldest first, then gifts. None shows while a test runs, so nothing moves the words. A rematch the strip under a result already offers isn't in its message too (`toldId`).
- A challenge's own page shows no news of challenges, so the next one never takes the player from the one they opened. Challenges shows none either, since its lists already tell it all.
- News that comes while the challenge panel is open waits (`useHoldNews`), since its message would move the panel and the page under it. It shows `PRESS_OVER_MS` after the panel closes, so the press that closed it still lands, or at once on the next test or page.
- News of a challenge goes once that challenge shows, however it was opened, or once it turns out to be gone (`useMarkSeen`). The answer says whether a finished one is still `unseen`, so one the account hasn't heard of yet is marked too, and looking again asks for nothing. It's never marked by the message alone, a load that failed or a tab nobody has looked at yet.
- A new page has to ask for its message, with `PageLayout`'s `showNotices` or a `Notices` of its own.
- A control that shows its own line for a failed change (like a Settings row) sends it through `useChangeLine`, which claims the `changeFailed` notice so the line never shows twice. If the control has gone by then, or shows another cat, the page keeps the line.
- The browser stops a name at 24 characters, so the caret and what an input method is composing stay as they are. `maxLength` counts a letter outside the basic plane twice, so `useNameEditor` adds those back. It lets a word run past 24 while it's composed, so `keep` cuts the name there too, its accents composed first, as the server counts them.
- A name the server refuses (`refused`, from a 400) goes back to its field as it was typed, and the line says what to try instead.
- Whatever closes the name's field keeps what was typed, apart from Esc. `useNameEditor` notes whose name it is as the field opens, so one typed before another account lands goes to neither.
- That line says things are back the way they were, so it goes once what it's about changes from anywhere. That's as narrow as the control, like one setting or whether one cat is out, so news of anything else leaves the line up. For a reset or its Undo, it's every setting in the group. That can take the line away early, but it never leaves it up once a read shows that the reset or Undo landed, even after another pick.

## Limits

- A component stays under 150 lines, not counting the helpers and subcomponents in its file. Extract subcomponents or hooks beyond that.
- Extract a hook when logic passes about 20 lines or is reused.
