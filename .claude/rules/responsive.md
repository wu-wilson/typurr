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
- Another width is only for a layout that needs the room, like Stats' two columns from 1000px.
- Use `md:` where only the spacing changes, and `useBreakpoint()` where the markup does: `phone`, `desktop`, or `wide` past 1920px. Layouts that part ways get a component each, like `PhoneBar` and `DesktopBar`.
- A tablet, or a phone held sideways, puts a finger on desktop's layout. So what depends on the finger asks `pointer-coarse:` or `useTouch()` and never the width, like a key hint, which hides on a touch screen.
- `useMediaQuery` is for anything else CSS can't answer. Components that ask the same query share one list, so a change redraws them in one render.

## Layout

- `PageLayout` frames every screen and puts `main` on one column, `w-col`, 1200px at most. Past that the page is just wider, and nothing scales.
- Only the bars, the cafe's room, a phone's cat stage, sheets and scrims run past the column.
- `phoneBar` picks a phone's top bar: `brand`, `title` or `back`. The last two hold the page's `h1`, so hide the page's own heading below `md`.
- Type and a result fit a 1210 by 686 window (`ResultStrip` shrinks to make it) and a 390 by 844 phone, with Next test always in view. Save image's line hangs in the 40px under desktop's result, which never moves for it.
- A small phone only just fits. A result's three links share a row down to 346px, and under 336px (`NARROW_EDGE_QUERY`) the shelf and the worn cat both move out to 8px, or two boxes wouldn't fit beside the cat.
- Whatever scrolls stops clear of the sticky bars through `scroll-padding` on `html`. What's in the header, but not its open menu, takes that back with a negative `scroll-margin`, or Chrome and Safari scroll the page when Tab reaches it.
- `TabBar`'s own sizes add up to the 64px in `--tabbar-h`, which keeps `main` and `scroll-padding` clear of it, so change them together.
- `Cafe/grid.ts` holds the tile's size and gap twice, in `GRID`'s class and as numbers for `gridBesidePage`, so tiles keep their size beside a cat's page. Change both.

## Touch

- Every tap target is at least 44px on a phone or under a finger. `.tap` stretches the hit area and leaves the look alone. The shared controls handle it themselves, and a text link adds `tap relative` or `min-h-11`.
- Targets that touch, and text fields, grow to 44px instead (`pointer-coarse:h-11`), since stretched areas would overlap or cover the words. Leave a gap between rows of targets that wrap.
- Text fields are 16px for a finger (`pointer-coarse:text-[16px]`), or an iPhone zooms in as one takes focus.
- Never limit zoom, and add `touch-pinch-zoom` to any `touch-action`.
- On a zoomed page (`zoomedIn()`, past 1.1 since a pinch back out can stop just short of 1), a swipe does nothing, and the view moves to a sheet or a reveal as it opens.
- A sheet drags closed from anywhere on it (`useSheetDrag`). Taps still land, a drag presses nothing, and a list longer than the sheet still scrolls.
- The typing input follows the caret (`useCaret`), since a browser scrolls to it with each key. It stops at the column's edge, so a phone turned upright doesn't overflow.
- While a touch keyboard is up on a phone, the test sits high and its shelf clears. A narrow window with a mouse keeps both as they were.

## Viewport

- Never use `h-screen` or `min-h-screen`. A full height frame is `min-h-dvh`, and a sheet stops at `90dvh` and scrolls its own list.
- Never overflow sideways, even for a frame, or Chrome zooms a turned phone out. A full width band uses `.bleed`, which stops at a classic scrollbar (`--scrollbar`, kept by `useScrollbarWidth`).
- The page holds still under a sheet or a reveal, with a classic scrollbar's room kept so nothing shifts (`html:has(#root[inert])`). Both also take a finger's drag themselves, since iOS Safari scrolls even a held page while its toolbars are hidden.
- `viewport-fit=cover` runs the page under a notch, so what sits on a screen edge pads itself with `env(safe-area-inset-*)`. The column, the bars and sheets already do, and `PageLayout` keeps `main` clear of the tab bar.
