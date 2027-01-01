---
paths:
  - "client/src/**/*.{ts,tsx}"
---

# Component Patterns

## Components

- In a file, imports come first, then types, constants, helpers and subcomponents, then the Props interface and the component. A subcomponent's Props sit right above it, or inline for a prop or two.
- A component stays under 150 lines, not counting its file's helpers and subcomponents. Extract a hook once logic passes about 20 lines or is reused.
- What several screens write alike, like a speed or a count, comes from `lib/format.ts`.

## The account

- `usePlayer` is the only copy of the account, and a guest's has the same shape, empty. Select one field at a time, or several through `useShallow`.
- Only the store's actions change the account, and only the store imports `api()`. Hooks read the account's other data through its `readAccount(path)`.
- An action that sends later than its press first checks that `sub` is still the one pressed on, as `useWear` does after its wipe. Otherwise it lands on whoever signed in meanwhile.
- A store action that resolves as `stale` outlived its session, so say nothing, except for a test, which wasn't saved.
- Read unsaved tests through `unsavedHere` and a waiting rematch through `useRematch`. Both outlive a sign in or out, so straight from the store they can be another account's.
- A page that needs an account goes through `SignedIn`, which keys it by `sub` so the next account to land gets it fresh. Type and a challenge's page have no such key, since a test or its result outlives a sign in or out.
- Seats are in the order the cafe draws them, so send a cat home with `seatsWithout` or `seatsSwapped`, never a plain `filter`.

## State

- Derive what you can from the store and props. `useState` is for the rest, like a picked chart point or what a data hook loaded.
- An effect reads the latest props or state through `useEffectEvent`, never a ref kept for it. A ref can still hold what a press or a request reads, what has to be current before the next render, or a value to compare with a later one.
- Memoize only when a dependency array or a ref needs the same value, or the work is costly. To save redraws, subscribe lower down first, as `TypingInput` and `TypingArea` do to `keystrokes`.
- State that a few components share is a store beside its hook that resets when `sub` changes, like `useCafeView`.

## Loading data

- What the account doesn't hold loads in a `use*` hook over `useAccountRead`, like `useStats`. A read whose session ends goes again if the same account lands, and never settles if another or a guest does, so the page shows neither its answer nor an error.
- `useChallenge` loads on its own, since it waits for other answers and keeps its error up while it retries. An effect like that guards against a stale response with a `cancelled` flag its cleanup sets.
- An answer kept outside React goes under the `sub` it was asked for, since another account can land before the cleanup runs. That isn't enough, so clear it when `sub` changes too: an account deleted and made again has the same one.
- `useAccountRead` loads again when its path changes. Give it whatever else makes the answer old, like `testCount` or the local day (`useToday`), since nothing catches one you leave out. `sub` isn't one, since the page is keyed by it.
- Keep the last answer while the next one loads, and drop it when a load fails. `useAccountRead` drops one for another path at once. A hook whose answer outlives its path or its page holds it itself through `onSettled`, like `useStats`, where another range's numbers stay until the load is slow.
- Back's scroll is cut short when a page opens shorter than it was left. So keep its last answer outside React (`useStats`, `useChallengeLists`), or hold the place of the rows that load.
- Put those rows last, as `CatFacts` does, so a failed load's line takes their place and moves nothing else.
- `LoadingLine` waits `LOADING_DELAY_MS`, so a fast load never flashes it. An error shows at once with a way to retry, in words from `toUserMessage`, never a status or a URL.

## Screens

- `App` shows no route until `GET /api/me` says who's here, so a screen never handles an unknown `auth`.
- A route change moves focus to `main`, unless the screen placed it, and reads out `PageLayout`'s `title`. The browser's tab reads Typurr on every screen.
- A screen opens at its top, unless Back puts it where it was left. Pass `PageLayout` a `view` when the content changes with no route change, so each view does too.
- A Sign in outside `SignInPage` calls `useUi().openSignIn` and carries `data-sign-in`, so pressing it leaves desktop's open menu open. Focus moves afterwards, or Firefox adds rings and a phone's Esc lands on the header.
- A new page has to ask for its message, with `PageLayout`'s `showNotices` or a `Notices` of its own.
- One `ErrorBoundary` wraps the routes, so a screen that throws keeps its header and any link recovers. Another wraps the app, for when the header or the shell throws.
- `Broken` can't trust anything that may have broken. So it reads no store, router or worn look, its cat is a still image, and both its ways out load the page afresh.

## Menus, popovers and sheets

- Anything that opens registers with `useEscape(close, open)`, and the most recent closes first. If a press outside closes it too, use `usePressOutside(close, isInside, open)` and count its button as inside, or the click opens it again.
- A menu or popover closes as focus moves on past it (`useFocusOutside`), so it never covers what has focus.
- A layout switch closes it for good. Keep the layout it opened in, as `Dropdown` does, or it opens by itself when the window changes back.
- A popover that takes focus is a `role="dialog"`, or Enter or Tab in it starts the next test from a result (`keepsKeys`).
- Only the reveals and a phone's `Sheet` are modal. They portal to `document.body` and make the app inert (`holdAppUnder`).
- An inert app can't take focus, so close a sheet in `flushSync` before you focus what's under it.

## Presses and focus

- A control that goes as it's used leaves focus somewhere that stays. Move it in the press, or afterwards only while `isFocusLost()`, as `useRetryFocus` does for a Try again.
- Two controls that take each other's place check `isSecondPress`, so the second half of a double click never presses the new one. So does a button in a sheet that can open with it right under the finger.
- A held Enter or Space presses only what it went down on (`guardHeldKeys`), so components need no guard of their own. Skip `event.repeat` where each arrow press saves or loads something.
- Safari never focuses a pressed button, so one that needs focus takes it itself, like the account button.
- A mousedown moves focus before the click lands. Prevent its default on a control that closes or hides as focus leaves, like an open `Dropdown` or the account sheet's Done.
- Firefox doesn't scroll to a box that takes focus while part of it shows, so scroll to it too, as `DeleteAccount` does.
- Safari copies or opens the share menu only straight from a press. Have what it sends ready before the press, and await nothing first (`useShareLink`).

## Sound

- A browser starts audio only in a press, so one that leads to a sound calls `wakeSounds`. Nothing waits on `playSound`, which plays at once or not at all.
- Reduce motion leaves sound alone, since Sound is a setting of its own. The audio session is `ambient`, so an iPhone's silent switch mutes it and the player's music plays on.

## Messages

- A line says what happened, what's safe and at most one next step, in place, never in a popup or a toast.
- Render it with `Message` in a `LiveRegion` that stays mounted, since a screen reader reads only what comes to a region already there. One that mounts with its region, or as a reveal closes, waits `ANNOUNCE_DELAY_MS`.
- A line that a press brings up can land off screen, so its region takes `useIntoView`'s ref, which leaves the page alone once the player has scrolled on.
- A page shows one message at a time (`usePageMessage`), and none while a test runs, so nothing moves the words.
- A control with its own line for a failed change sends it through `useChangeLine`, which claims the `changeFailed` notice so it never shows twice. The line goes once `about` changes, so keep that as narrow as the control, or the whole group for a reset.
- Another player's name goes in as text through `FriendName`, whose `bdi` keeps a right to left name from reordering the sentence. Use `shownName` where only a string fits, like a label.
