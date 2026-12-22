---
paths:
  - "client/src/**/*.tsx"
  - "client/src/**/*.css"
---

# Responsive Design

## Breakpoints

Mobile first. The theme in `index.css` has one breakpoint, `md` 768px, where desktop begins, and it carries every width class but two: Stats sets its chart and key map side by side from 1000px (`min-[1000px]:`), where both fit, and a test left alone adds tab's hint beside Start again from 1024px (`[@media(max-width:1023px)]:hidden`). The room's steps to 3x at 1280px and 4x past 1920px are media queries in `useRoomScale` and `useBreakpoint`. A few classes follow the pointer rather than the width, a finger (`pointer-coarse:`), like the key hints a touch screen hides, or a mouse (`pointer-fine:`), like the typing input fixed to the window. There's no collapsed header state.

- Where the markup differs and not just the spacing, `useBreakpoint()` decides: `phone` below 768px (`DESKTOP_QUERY` in `constants/layout.ts`, which the store's device defaults follow too), `wide` past 1920px, `desktop` between. Phone and desktop get their own components where their layouts part ways (`PhoneBar` and `DesktopBar`, a `Sheet` on a phone and a dropdown on desktop). Everything else is Tailwind's `md:`.
- `useMediaQuery` is for the few other questions CSS can't answer in markup, like whether there's a keyboard to focus the test for. `useTouch` asks the one several screens share: whether the pointer is a finger.

## Layout

- Every page aligns to one column, `--col`: 1200px at most, with 24px gutters from desktop up and 20px on a phone, widened to a notch's safe area. `PageLayout` puts `main` on it, and from desktop up the header's contents sit in it too, while a phone's top bar keeps its own 14px from the screen's edges. Wider than the column the extra width is calm page background, and nothing scales. Only the header's tint and hairline, the Cafe's room band and a phone's cat stage (`.bleed`), a phone's tab bar and sheets, and the scrims run past it.
- `PageLayout` frames a screen: the sticky header (56px plus its hairline) in the worn cat's tint, `main`, and on a phone a 52px top bar and the 64px tab bar for the four places (Type, Cafe, Shop, Stats), on every page.
- The phone's top bar comes in three kinds: `brand` on Type and pages like Not found, `title` on the places, Settings, Account and About, and `back` on a cat's page and `NotMet`, named for the cat, where `PageLayout`'s `onBack` says where Back goes. With `title` and `back` it holds the page's `h1`, so the page's own heading hides below `md`.
- The account menu is a dropdown under the profile cat from desktop up and a sheet on a phone, and a guest's holds Continue with Google with a quiet Privacy and terms link under it. About isn't in the nav: the sign in pages, a guest's menu and Account link to it as Privacy and terms. Pickers open as menus from desktop up and as sheets on a phone (`Dropdown`).
- The type and results screens center in the space under the header, with 40px kept free below from desktop up (where Save image's line hangs under the results, so they never move as it comes) and 16px on a phone, and fit a 1210 by 686 window and a 390 by 844 phone. A phone's results start at the top. On a phone with a touch screen, while the typing input has focus and its keyboard is up, the test sits high, clear of it, with the starter boxes out of the way, and a narrow window with a mouse keeps the boxes and stays centered, its even 16px padding (`py-4`) holding it off the header in a short window. On a phone narrower than 336px the shelf's boxes and the worn cat stand 8px in from the card's ends instead of 16, so two boxes and the cat fit side by side. Pages (the Cafe, Stats, Settings, Account and About) start 28 to 32px under the header from desktop up, and nearer on a phone, whose top bar holds their title. They scroll and end on their own bottom padding. Whatever scrolls stops clear of the sticky header and the tab bar (`scroll-padding` in `index.css`).

## The Room

- One room, one pixel scale: `useRoomScale()` gives 2x below a 1280px window and on phones, 3x to 1920px and 4x past it. A cat outside the room, on a card's top edge or a hairline, draws at `usePerchScale()`: 3x from desktop up and 2x on a phone. The shop's card keeps 3x on a phone too, and 2x under 360px, where its three cats wouldn't fit. The reveals' cats and a cat page's stage draw at 4x, and tiles at 2x. Never a fraction, and always `image-rendering: pixelated`.
- Every size and place in a room is art pixels times the scale. Sitting, cheering and walking sprites are 32 by 32 and the nap is 48 by 32.
- The Cafe's room (`CafeRoom`, laid out by `Room/cafeLayout.ts`) is a band 118 art pixels tall across the whole window, with the header's hairline above and below. The band draws its lines and its own margins: 18px under the title or a line above it from desktop up, and on a phone right under the top bar, its top line tucked under the bar's own. It shares its spare width between groups of furniture and adds extra groups as the width allows. On a phone it pans sideways across a 381 art pixel room, starting at the bed (`PAN_START`), with pan marks under it, and with nobody in it, before the first cat or for a guest, it's one screen wide instead (`BARE_CAFE`).
- The Cafe's grid is 3 across on a phone and, from desktop up, as many 103px tiles as fit with 10px gaps, at most 10 (`GRID`): 10 at 1162 and 1200 and 8 at 976. Beside a cat's page the tiles keep that size, as many as leave the page at least 320px (`gridBesidePage`), and the page takes the rest of the row, docked inside the column's right edge and pinned 16px under the header.

## Touch Targets

- Every tap target on a phone is at least 44px, even when what it belongs to looks smaller. Below `md` or where the pointer is coarse, `.tap` stretches a control's hit area to 44px through an `::after`. `Button`, `IconButton`, `Segmented`, `Tabs`, `Dropdown` and `Checkbox` carry it or grow to 44px on a phone themselves, and text links add `tap relative` or `min-h-11`. A finger meets desktop's layout too, on a tablet or a phone held sideways. What `.tap` can't stretch there grows to 44px itself (`pointer-coarse:h-11`): rows that touch, like a menu's and the toughest keys', and text fields, whose words a stretched area would cover.

## Viewport

- Never use `h-screen` or `min-h-screen`. Full-height frames use `min-h-dvh`, and a sheet stops at `90dvh` and scrolls only its own list. The page holds still under a sheet or a reveal, keeping a classic scrollbar's room (`html:has(#root[inert])` in `index.css`), and both take a finger's drag themselves, since iOS Safari scrolls even a held page while its toolbars are hidden.
- A sheet drags down to close (`useSheetDrag`). From a press anywhere on it, the sheet follows the finger once it has moved 6px, so taps still land and a press that drags presses nothing, then closes past a third of its height or on a flick and springs back otherwise. Pulled up, it gives a little and settles back. A list with room to scroll keeps a drag up from its top and any drag once it's scrolled, and a mouse drags the sheet only from outside its list, like the grab bar or head row.
- `index.html` sets `viewport-fit=cover` for notched phones and `maximum-scale=1.0`.
- Respect the safe areas (`env(safe-area-inset-*)`): the column's gutters widen to the side insets, the header pads its top, and the tab bar and sheets pad the edges they sit against. On a phone `PageLayout`'s frame keeps the tab bar's height plus the bottom inset clear below `main`, so a page's own bottom padding still sits above the tab bar.
- Never allow horizontal overflow: `overflow-x: hidden` on `html`, and a full-bleed band pulls out of the column with `.bleed`, which stops at a classic scrollbar (`--scrollbar`, kept by `useScrollbarWidth`).

## States

- Every state has designed UI at phone and desktop: loading, empty, a load or a save that failed, a guest's sign in page (`SignInPage`), errors in place, a screen that broke, not found, and a cat not met yet.
