---
paths:
  - "client/src/**/*.{ts,tsx}"
---

# Component Patterns

## Components

- In a file, imports come first, then types, constants, helpers and subcomponents, then the Props interface and the component. A subcomponent's Props sit right above it, or inline for a prop or two.
- A component stays under 150 lines, not counting its file's helpers and subcomponents. Extract a hook once logic passes about 20 lines or is reused.
- What several screens write alike, like a speed or a count, comes from `lib/format.ts`.

## State

- `usePlayer` is the only copy of the account, and a guest's has the same shape, empty. Select one field at a time, or several through `useShallow`.
- Only the store's actions change the account, and only the store imports `api()`. Hooks read everything else through `readAccount(path)`.
- Derive what you can from the store and props. `useState` is for the rest, like a picked chart point or what a data hook loaded.
- An effect reads the latest props or state through `useEffectEvent`, never a ref kept for it. A ref can still hold what a press or a request reads, what has to be current before the next render, or a value to compare with a later one.
- Memoize only when a dependency array, a `memo` component or a ref needs the same value, or the work is costly.
- Key a signed in page by `sub` (`<StatsPage key={sub} />`), so an account that lands from another tab gets it fresh. Type and a challenge's page have no such key, since a test or its result outlives a sign in or out.
- State that a few components share is a store beside its hook that resets when `sub` changes, like `useCafeView`.
- Seats are in the order the cafe draws them, so take a cat out with `seatsWithout` or `seatsSwapped`, never a plain `filter`.

## Loading data

- What the account doesn't hold loads in a `use*` hook over `readAccount`, like `useStats`. A read whose session ends goes again if the same account lands, and never settles if another does, so the page shows neither its answer nor an error.
- Guard each loading effect against a stale response with a `cancelled` flag its cleanup sets. An answer kept outside React also goes under the `sub` it was asked for, since another account can land before the cleanup runs.
- Load again when what an answer follows changes, like `testCount` or the local day (`useToday`).
- Keep the last answer while the next one loads, and drop it when a load fails. What the account has already made wrong goes at once, like the shop's count of cats left once a cat is met.
- Back's scroll is cut short when a page opens shorter than it was left. So keep its last answer outside React (`useStats`, `useChallengeLists`), or hold the place of the rows that load.
- Put those rows last, as `CatFacts` does, so a failed load's line takes their place and moves nothing else.
- Clear a kept answer when `sub` changes, since an account deleted and made again has the same one.
- `LoadingLine` waits `LOADING_DELAY_MS`, so a fast load never flashes it. An error shows at once with a way to retry, in words from `toUserMessage`, never a status or a URL.

## Screens

- `App` shows no route until `GET /api/me` says who's here, so a screen never handles an unknown `auth`.
- The router moves at once (`useTransitions={false}`), so a sign out and its move to Type land in one frame.
- `PageLayout`'s `title` is read aloud when the route changes. The browser's tab reads Typurr on every screen.
- A screen that needs an account renders `SignInPage` for a guest. A Sign in elsewhere calls `useUi().openSignIn` and carries `data-sign-in`, so pressing it leaves desktop's open menu open.
- A new page has to ask for its message, with `PageLayout`'s `showNotices` or a `Notices` of its own.
- One `ErrorBoundary` wraps the routes, so a screen that throws keeps its header and any link recovers. Another wraps the app, for when the header or the shell throws.
- `Broken` can't trust anything that may have broken. So it reads no store, router or worn look, its cat is a still image, and both its ways out load the page afresh.

## Presses and focus

- Anything that opens registers with `useEscape(close, open)`, and the most recent closes first. If a press outside closes it too, use `usePressOutside(close, isInside, open)` and count its button as inside, or the click opens it again.
- A control that goes as it's used leaves focus somewhere that stays. Move it in the press, or afterwards only while `isFocusLost()`, as `useRetryFocus` does for a Try again.
- Two controls that take each other's place check `isSecondPress`, so the second half of a double click never presses the new one. So does a button whose sheet can open right under the finger.
- A held Enter or Space presses only what it went down on (`guardHeldKeys`), so components need no guard of their own. Skip `event.repeat` where each arrow press saves or loads something.
- A browser starts audio only in a press, so one that leads to a sound calls `wakeSounds`. Nothing waits on `playSound`, which plays at once or not at all.
- Reduce motion leaves sound alone, since Sound is a setting of its own. The audio session is `ambient`, so an iPhone's silent switch mutes it and the player's music plays on.

## Messages

- A line says what happened, what's safe and at most one next step, in place, never in a popup or a toast.
- Render it with `Message` in a `LiveRegion` that stays mounted, since a screen reader reads only what comes to a region already there. One that mounts with its region, or as a reveal closes, waits `ANNOUNCE_DELAY_MS`.
- A line that a press brings up can land off screen, so its region takes `useIntoView`'s ref, which leaves the page alone once the player has scrolled on.
- A page shows one message at a time (`usePageMessage`): a notice, then tests still unsaved, then news of a challenge, oldest first, then gifts.
- None shows while a test runs, so nothing moves the words. News and gifts also wait out a test that's paused or left alone.
- A control with its own line for a failed change sends it through `useChangeLine`, which claims the `changeFailed` notice so it never shows twice. The line goes once `about` changes, so keep that as narrow as the control, or the whole group for a reset.
