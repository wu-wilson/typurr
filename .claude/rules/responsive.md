---
paths:
  - "client/src/**/*.{tsx,css}"
  - "client/index.html"
  - "client/src/hooks/{useBreakpoint,useCaret,useCatNav,useMediaQuery,useScrollbarWidth,useSheetDrag,useTouch}.ts"
  - "client/src/components/Cafe/grid.ts"
  - "client/src/constants/layout.ts"
  - "client/src/lib/{focus,geometry}.ts"
---

# Responsive design

## Breakpoints

- Mobile first. Desktop begins at `md`, the theme's only breakpoint. Its 768px is also in `index.css`'s own media queries and in `DESKTOP_QUERY`, so change them together.
- Use another width only where a layout needs it, like Stats' two columns from 1000px.
- Use `md:` where only the spacing changes, and `useBreakpoint()` where the markup does: `phone`, `desktop`, or `wide` past 1920px. Layouts that part ways get a component each, like `PhoneBar` and `DesktopBar`.
- A tablet, or a phone held sideways, puts a finger on desktop's layout. So for what depends on the finger, like hiding a key hint, ask `pointer-coarse:` or `useTouch()`, since the width can't tell.
- `useMediaQuery` is for anything else CSS can't answer. Components that ask the same query share one list, so a change redraws them in one render.

## Layout

- `PageLayout` frames every route and puts `main` on one column, `w-col`, 1200px at most. Past that the page is just wider, and only the cafe's room scales up.
- From desktop up a page's title starts 28 to 32px under the header (`md:pt-8`). On a phone, whose bar holds the title, the content starts nearer, 20px down on most pages (`max-md:pt-5`). The page also ends on padding of its own, like `pb-16`.
- Only the bars, the cafe's room, a phone's cat stage, sheets and scrims run past the column.
- `phoneBar` picks a phone's top bar: `brand`, `title` or `back`. The last two hold the page's `h1`, so hide the page's own heading below `md`.
- What the page scrolls to stops clear of the sticky bars, through `scroll-padding` on `html`. What's in the header, but not its open menu, takes that back with a negative `scroll-margin`, or Chrome and Safari scroll the page when Tab reaches it.
- `TabBar`'s own sizes add up to the 64px in `--tabbar-h`, which keeps `main` and `scroll-padding` clear of it, so change them together.
- `Cafe/grid.ts` holds the tile's size and gap twice, in `GRID`'s class and as numbers for `gridBesidePage`, so tiles keep their size beside a cat's page. Change both.

## Fit

- Type and a result fit a 1210 by 686 window (`ResultStrip` shrinks to make it) and a 390 by 844 phone. Just after a challenge is sent, Save image can take a scroll on that phone, but Next test stays in view.
- From desktop up, 40px stays free under a result. Save image's line hangs there, so the result doesn't move as it comes.
- A small phone only just fits. A result's three links share a row down to 346px (359 while one says Saving image), and under 336px (`NARROW_EDGE_QUERY`) the shelf and the worn cat both move out to 8px, or two boxes wouldn't fit beside the cat.

## Touch

- Every tap target is at least 44px on a phone or under a finger. `.tap` stretches the hit area and leaves the look alone. The shared controls handle it themselves, and a text link adds `tap relative` or `min-h-11`.
- Targets that touch, and text fields, grow to 44px instead (`pointer-coarse:h-11`), since stretched areas would overlap or cover the words. Leave a gap between rows of targets that wrap.
- Text fields are 16px for a finger (`pointer-coarse:text-[16px]`), or an iPhone zooms in as one takes focus.
- Never limit zoom, and add `touch-pinch-zoom` to any `touch-action`.
- On a zoomed page (`zoomedIn()`, past 1.1 since a pinch back out can stop just short of 1), a swipe across a cat's stage keeps the cat, and the view moves to a sheet or a reveal as it opens.
- A finger drags a sheet closed from anywhere on it, and a mouse from anywhere but its list (`useSheetDrag`). Taps still land, and a drag presses nothing. A list longer than the sheet still scrolls, and takes the sheet along only from its top.
- The typing input follows the caret (`useCaret`), since a browser scrolls to it with each key. It stops at the column's edge, so a phone turned upright doesn't overflow.
- While a touch keyboard is up on a phone, the test sits high, and the boxes or message on its shelf step aside. A narrow window with a mouse keeps both as they were.

## Viewport

- Never use `h-screen` or `min-h-screen`. A full height frame is `min-h-dvh`, and a sheet stops at `90dvh` and scrolls its own list.
- Never let the page overflow sideways, even for a frame, or Chrome zooms a turned phone out. A full width band uses `.bleed`, which stops at a classic scrollbar (`--scrollbar`, kept by `useScrollbarWidth`).
- The page holds still under a sheet or a reveal, with a classic scrollbar's room kept so nothing shifts (`html:has(#root[inert])`). Both also take a finger's drag themselves, since iOS Safari scrolls even a held page while its toolbars are hidden.
- `viewport-fit=cover` runs the page under a notch, so what sits on a screen edge pads itself with `env(safe-area-inset-*)`. The column, the bars and sheets already do, and `PageLayout` keeps `main` clear of the tab bar.
