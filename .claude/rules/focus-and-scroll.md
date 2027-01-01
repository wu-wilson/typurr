---
paths:
  - "client/src/{App,main}.tsx"
  - "client/src/lib/{focus,heldKeys,secondPress}.ts"
  - "client/src/hooks/use{Back,BarFocus,CafeGrid,CafeNav,CafeView,CatNav,Escape,FocusOutside,IntoView,PressOutside,RetryFocus,RouteChange,SignInFlow,TestFocus}.ts"
  - "client/src/components/common/{AccountMenu,AccountSlot,DesktopBar,Dropdown,DropdownList,PageLayout,PhoneBar,Sheet,TabBar,Tooltip}.tsx"
  - "client/src/components/{Cafe,CatDetail,Reveal}/*.tsx"
  - "client/src/components/Room/{CafeRoom,RoomCat,RoomLink,ScrollMarks}.tsx"
  - "client/src/components/Account/DeleteAccount.tsx"
  - "client/src/components/Settings/SettingsScreen.tsx"
  - "client/src/components/Test/{LeftAlone,TestPage}.tsx"
  - "client/src/components/Results/{ChallengeButton,ResultLayout}.tsx"
---

# Focus and Scroll

## Scroll on a route change

Each of these waits for the one before, so keep the order:

1. `PageLayout` and `useRouteChange` scroll to the top before paint. `PageLayout` covers a screen that takes another's place with no route change, as when a session ends or Type's `view` changes.
2. `useCafeNav` restores the cafe's scroll and focus in a microtask, and `SelectBar` comes into view in a later one.
3. On Back, the browser restores its own scroll.
4. A frame later, a cat's panel (`useOpened`) and what took focus come into view. The panel's effect runs before `useCafeReturn`'s, so its own microtask would be too soon.

Firefox before 164 restores the scroll without laying out the new page (Mozilla's bug 2075547). That cuts it short at the old page's height, and lets the marks `ScrollMarks` adds push it further down on every Back. So `useRouteChange` reads the layout there in a microtask, after those marks are drawn and before Firefox restores.

## Back to the cafe

- On a phone a cat's page replaces the cafe, so the cafe keeps its scroll under its history entry's key as it unmounts. The page sets what gets focus back each time it shows (`useCatReturn`), since Forward opens it with no press.
- Choose who's out on that page opens the cafe in a new entry, which takes the scroll of the cafe left last (`lastLeft`).
- Forward from that page into the cafe restores nothing, so its scroll is the browser's. `routerEntryIndex` tells it from Back.
- `byRoom` in an entry's state sends focus back to the cat in the room and not its tile.
- The grid sorts only as the cafe opens or a cat is met, and its Out filter keeps a cat just sent home, so no tile moves under a press.

## Focus

- A sign in or out swaps the page with no route change, so `useSignInFlow` catches the focus that falls then.
- The first screen is a page load, so it neither takes focus nor is read out, even once the launch has moved a phone to the cafe.
- `focusMain` takes its `tabindex` off again as focus leaves or a press lands, so Tab goes on from a click on plain text.
- A layout switch swaps whole controls. `useBarFocus` moves focus to the new bars' match, then a screen places its own, and `App` comes last, sending what's still lost to `main`.
- The header's `key` lets `useBarFocus` see focus go as the layout switches.
- `App` closes the account menu only after the next page has drawn, so `shownAt` keeps that page's header from opening it first.
- `RoomLink` hands its focus on, since Naru's link is drawn again as Sasu joins him in the bed or leaves it.
- `GiftReveal` sets `announced` in an effect. Worked out in render, a gift would be read out before focus moves to the hint, and so would one that never opened, once it leaves the account.

## Presses and overlays

- `holdAppUnder` counts its holds, since one sheet or reveal can open from another.
- `Tooltip` has a listener of its own in place of `usePressOutside`, since a mouse press leaves it open.
- Safari doesn't count taps in `detail`, so `watchDoubleTaps` goes by their time and place. A key's press has a `detail` of 0 and always counts.
