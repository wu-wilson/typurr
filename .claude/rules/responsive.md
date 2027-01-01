---
paths:
  - "client/src/**/*.tsx"
  - "client/src/**/*.ts"
  - "client/src/**/*.css"
  - "client/index.html"
---

# Responsive Design

## Breakpoints

Mobile first. The theme in `index.css` has one breakpoint, `md` 768px, where desktop begins, and it carries every width class but two: Stats sets its chart and key map side by side from 1000px (`min-[1000px]:`), where both fit, and a test left alone adds tab's hint beside Start again from 1024px (`[@media(max-width:1023px)]:hidden`). The steps in the room's scale are media queries in `useRoomScale` and `useBreakpoint`. A few classes follow a finger rather than the width (`pointer-coarse:`), like the key hints a touch screen hides.

- Where the markup differs and not just the spacing, `useBreakpoint()` decides: `phone` below 768px (`DESKTOP_QUERY` in `constants/layout.ts`, which the store's device defaults follow too), `wide` past 1920px, `desktop` between. Phone and desktop get their own components where their layouts part ways (`PhoneBar` and `DesktopBar`, a `Sheet` on a phone and a dropdown on desktop). Everything else is Tailwind's `md:`.
- `useMediaQuery` is for the few other questions CSS can't answer in markup, like whether there's a keyboard to focus the test for. Components that ask the same query share one list, so a change redraws them in one render. `useTouch` asks the one several screens share: whether the pointer is a finger.

## Layout

- Every page aligns to one column, `--col` (`w-col`): 1200px at most, with 24px gutters (`--gutter`) from desktop up and 20px on a phone, widened to a notch's safe area. `PageLayout` puts `main` on it, and from desktop up the header's contents sit in it too, while a phone's top bar keeps its own 14px from the screen's edges. Wider than the column the extra width is calm page background, and nothing scales. Only the header's tint and hairline, the Cafe's room band and a phone's cat stage (`.bleed`), a phone's tab bar and sheets, and the scrims run past it.
- `PageLayout` frames a screen: the sticky header in the worn cat's tint, `main`, and on a phone a top bar and the tab bar for the four places (Type, Cafe, Shop, Stats), on every page.
- The phone's top bar comes in three kinds: `brand` on Type, a challenge and pages like Not found, `title` on the other places, Settings, Account, Challenges and About, and `back` on a cat's page and `NotMetPage`, named for the cat, where `PageLayout`'s `onBack` says where Back goes. With `title` and `back` it holds the page's `h1`, so the page's own heading hides below `md`.
- The account menu is a dropdown under the profile cat from desktop up and a sheet on a phone, and a guest's holds Continue with Google with a quiet Privacy and terms link under it. About isn't in the nav: the sign in pages, a guest's menu and Account link to it as Privacy and terms, and Google's sign in as the privacy policy. Pickers open as menus from desktop up and as sheets on a phone (`Dropdown`), though the profile picture's opens in place (`ProfilePicker`).
- The type and results screens center in the space under the header, and fit a 1210 by 686 window and a 390 by 844 phone. 40px stays free below them from desktop up, where Save image's line hangs under the results so they never move as it comes, and 16px on a phone. A phone's results start at the top, and under a challenge just sent, Save image can take a scroll while Next test stays in view. The three links under them sit 20px apart, closer on a phone under 390px so they fit one row down to 346px, and down to 359px while one says Saving image.
- Challenges sets what's still open beside what's finished from desktop up, and one under the other on a phone. A part with nothing in it leaves no gap, so the finished ones alone take the left half. A long one just scrolls with the page, newest first, since the server stops each at 50.
- The typing input goes along with the caret (`useCaret`), a line tall, since a browser scrolls to it with each key. It stops at the column's edge, so a phone turned upright doesn't overflow.
- On a phone with a touch screen, while the typing input has focus and its keyboard is up, the test sits high, clear of it, with the starter boxes, the letters being practiced, a challenge's invite or a rematch's words out of the way. A narrow window with a mouse keeps them and stays centered. Below 336px the shelf's boxes and the worn cat stand 8px in from the card's ends instead of 16, so two boxes and the cat fit side by side.
- Pages (the Cafe, Stats, Settings, Account, Challenges and About) start 28 to 32px under the header from desktop up, and nearer on a phone, whose top bar holds their title. They scroll and end on their own bottom padding. Whatever scrolls stops clear of the sticky header, the tab bar and a phone's home indicator, with room for a focus ring (`scroll-padding` in `index.css`). What's in the header takes the same height back off as a negative `scroll-margin`, or Chrome and Safari scroll the page when Tab reaches it. The account menu's rows don't, since they hang below the header.

## The Room

- One room, one whole pixel scale (`useRoomScale()`), and every size and place in it is art pixels times that scale. The `pixel-art` skill has the scale each place draws at.
- The Cafe's room (`CafeRoom`, laid out by `Room/cafeLayout.ts`) is a band 118 art pixels tall across the whole window, with the header's hairline above and below. The band draws its lines and its own margins: 18px under the title or a line above it from desktop up, and on a phone right under the top bar, its top line tucked under the bar's own. It shares its spare width between groups of furniture and adds extra groups as the width allows. On a phone it pans sideways across a 381 art pixel room, starting at the bed, or a little past it on a narrow phone so the cat on the tower shows whole (`panStart`), with pan marks under it, and with nobody in it, before the first cat or for a guest, it's one screen wide instead (`BARE_CAFE`).
- The Cafe's grid is 3 across on a phone and, from desktop up, as many 103px tiles as fit with 10px gaps, at most 10 (`GRID`): 10 at 1162 and 1200 and 8 at 976. Beside a cat's page the tiles keep that size, as many as leave the page at least 320px (`gridBesidePage`), and the page takes the rest of the row, docked inside the column's right edge and pinned 16px under the header.

## Touch Targets

- Every tap target on a phone is at least 44px, even when what it belongs to looks smaller. Below `md` or where the pointer is coarse, `.tap` stretches a control's hit area to 44px through an `::after`. `Button`, `IconButton`, `Segmented`, `Tabs`, `Dropdown` and `Checkbox` carry it or grow to 44px on a phone themselves, and text links add `tap relative` or `min-h-11`. A finger meets desktop's layout too, on a tablet or a phone held sideways. What `.tap` can't stretch there grows to 44px itself (`pointer-coarse:h-11`): what touches, like a menu's rows, the toughest keys and segments side by side (`pointer-coarse:min-w-11`), and text fields, whose words a stretched area would cover. Stats' segments sit 12px apart where they wrap, so neither row's areas cover the other's.

## Viewport

- Never use `h-screen` or `min-h-screen`. Full-height frames use `min-h-dvh`, and a sheet stops at `90dvh` and scrolls only its own list. The page holds still under a sheet or a reveal, keeping a classic scrollbar's room (`html:has(#root[inert])` in `index.css`), and both take a finger's drag themselves, since iOS Safari scrolls even a held page while its toolbars are hidden.
- A sheet drags down to close, from a press anywhere on it, and springs back when let go early (`useSheetDrag`). Taps still land, and a press that drags presses nothing. A list longer than the sheet still scrolls, with a drag down from its top taking the sheet, and a mouse drags it only from outside the list, like the grab bar or head row.
- `index.html` sets `viewport-fit=cover` for notched phones and doesn't limit zoom, so anyone can pinch in. What sets its own `touch-action` (sheets, a cat's stage and the result's chart) includes `touch-pinch-zoom`, and a second finger drops a sheet's press unless it's already dragging. On a zoomed page (`zoomedIn()`, past 1.1, since a pinch back out can stop just short of 1), a drag across a cat's stage keeps the cat, and the view moves to a sheet or reveal as it opens.
- Text fields are 16px for a finger (`pointer-coarse:text-[16px]`), since an iPhone zooms in on a smaller one as it takes focus.
- Respect the safe areas (`env(safe-area-inset-*)`): the column's gutters widen to the side insets, the header pads its top, and the tab bar and sheets pad the edges they sit against. On a phone `PageLayout`'s frame keeps the tab bar's height plus the bottom inset clear below `main`, so a page's own bottom padding still sits above the tab bar.
- Never allow horizontal overflow, even for a frame, or Chrome zooms a turned phone out: `overflow-x: hidden` on `html`, and a full-bleed band pulls out of the column with `.bleed`, which stops at a classic scrollbar (`--scrollbar`, kept by `useScrollbarWidth`).
