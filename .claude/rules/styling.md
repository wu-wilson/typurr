---
paths:
  - "client/src/**/*.{tsx,css}"
  - "client/index.html"
  - "client/src/components/**/*.ts"
  - "client/src/constants/animations.ts"
  - "client/src/hooks/{useCaret,useGiftCard,useLookWipe,useMotion,useRevealPhase,useSheetDrag}.ts"
---

# Styling

The cats, the mystery box and the logo are the only pixel art. Everything else is flat, with small, dense type: interface text is 12 to 15px. The `design-tokens` skill has every value.

## The look

- No pills or `rounded-full`, gradients, glows, glass, blur, sparkle icons, emoji, or colored status dots and badges. Corners stop at 8px.
- No `·`, `•` or `∙` between things. Use space, a comma, "with" or separate elements.
- One filled button a screen: a `primary`, or the `dangerFilled` a typed confirm takes once it's ready. The rest are `secondary`, `ghost` or `danger`, and text links are `.lnk`.
- On a phone the primary runs the full width, apart from Done while choosing who's out.
- A cat rests on a surface you can see, with its feet on the line: a card's top edge (`CatPerch`), a hairline (`CatStand`) or the room's floor.
- Icons go only where they help a control read: icon-only buttons, the search field, chevrons, ticks and the tab bar. Text buttons, menu rows and messages have none.
- `RarityStars` is the one colored mark, the same in every look. Show its word where there's room, and put it in the spoken name where there isn't.
- Say a new best in words. A score or average with no tests says none yet, though a count can show 0.

## Tokens

- Every color, layer, soft shadow and shared text size is a token in `index.css`. Never hardcode a hex in a component.
- Use a type role (`text-body`, `font-mono text-stat`) where one fits. A size only a place or two needs stays raw.
- In a class, a translucent color is `color-mix` in an arbitrary value, like `bg-[color-mix(in_srgb,var(--acc)_30%,transparent)]`, and not `bg-acc/30`.
- Inline `style` is for what Tailwind can't express, like art pixels times the scale, custom properties and seed colors.

## Components

Start with these, most of them in `components/common/`. They carry their own sizes, states and hit areas, so don't restyle them.

| For | Use |
|---|---|
| A surface | `Card` |
| A button, or a link that looks like one | `Button`, `ButtonLink` |
| A button with only an icon | `IconButton` |
| Something to tick | `Checkbox`, or `TickBox` for the box alone |
| A choice of a few | `Segmented`, with `tone="plain"` in Settings |
| A choice from a list | `Dropdown`, which opens a sheet on a phone |
| A filter with counts | `Tabs` |
| A search | `SearchField` |
| A menu, a picker or a panel on a phone | `Sheet` |
| A few words on hover, focus or a tap | `Tooltip`, or `.tip` on an element of your own |
| What happened, beside what it's about | `Message`, or `Notices` for the page's own |
| A page with one thing to say | `PageState` |
| A titled group of rows | `Section` |
| A speed chart | `ChartPlot` |
| A box or a gift opening | `RevealShell` |

- Where one line takes another's place, stack both in one grid cell, so nothing around them moves. The challenge panel does it with its quiet line and a problem.
- `.btn` sets `line-height: 1` in plain CSS, since `leading-none` sets a variable that `btn-sm`'s text size would pick up.
- `CatPerch` lays a clear border over the card's own, since a 1px offset can leave a gap on a scaled screen.
- The bars fade over white during a test, so the page never shows through. The header's white is a `before:` layer and not a background, since Safari on an iPhone colors its status bar from the backgrounds it finds there.
- A `bare` sheet hides its title and Done until Done takes focus, so a keyboard or a screen reader can still close it.
- Open a tip on focus only when it's `:focus-visible`, since a window coming forward hands old focus back.
- Continue with Google (`.gbtn`) keeps the look of Google's own button, as its branding asks.
- Save image's card keeps its logo, number and cat in the middle 630px square, clear of a crop.

## Type

- Lexend sets the interface. Chivo Mono sets the typing words and every figure: stats, the timer, kibble, prices, odds and lengths. A number inside a sentence stays in Lexend, apart from a locked cat's price.
- Sizes and `--spacing` are in px, so a browser's font size setting changes neither. It can still enlarge the text alone, like Safari's Zoom Text Only.
- So where words can wrap, use a least height (`min-h-9`) and a unitless line height, and let a row that can fill up wrap.
- Text that can wrap takes `text-pretty`, so it doesn't end on a lone word, or `text-balance` where Safari's `text-pretty` would add a line.
- The typing words turn ligatures off, or Chrome joins an f and an i.

## States

- Hover applies only where a fine pointer can hover, which the `hover` variant in `index.css` takes care of. Rows and unfilled buttons fill with the wash, and tabs and links darken.
- A press darkens a button, and never moves or scales it.
- Focus shows only on `:focus-visible`, for most controls as an accent outline 2px out. Draw it inside (`focus-visible:-outline-offset-4`) where a control runs to an edge.
- Boxed fields and dropdown triggers take `.field-ring` instead, while focused or open. What focus is only sent to, like a heading, `main` or a sheet, takes `focus:no-ring`, an outline only forced colors show.
- A chosen segment or row, or a tile that's out, is the tint with `acc-t` text, though Settings' segments are raised white. An open or waiting tile and a picked avatar take a 2px accent ring (`shadow-picked`, `shadow-ring`). Tabs just turn to ink.
- The state lives in an attribute, like `aria-pressed`, `aria-selected`, `aria-current` or `checked`.
- A disabled button is the wash with `ink-4` text and no outline, and a busy `.lnk` is `ink-3` text with no underline. Let its label say why, like 20 more kibble. One that must keep focus takes `aria-disabled`, which brings its look and makes `Button`, but not a plain `button`, drop its `onClick`.
- `ink-4` is under 4.5 to 1 on white, so it's never the only carrier of meaning. Wrong letters are underlined as well as red, so they read without color.

## Forced colors

- Forced colors, like a Windows contrast theme, drop shadows and fills. A control drawn only with those joins the `forced-colors` block in `index.css`, and one that must keep its colors takes `forced-color-adjust-none`.
- That block sets its tokens on `body`, since Save image reads them from `:root`.
- Gridlines never take GrayText, which is bright in some themes. A modal's outline sits outside it, clear of a gift's stage.

## Motion

- Pixel art moves in steps and never eases, as the `pixel-art` skill says.
- Interface motion is a fade (`.fade`) or a small move, in about 200ms. A page's message comes in that way and goes at once.
- A message held `invisible` plays its entrance (`.notice-in`) only once it shows, or nobody would see it.
- A gift's card plays its own beats (`GIFT_BEATS`), and a press skips to the whole card.
- As a gift's card closes, its kibble flies to the header and counts up there. Everywhere else, kibble changes at once.
- A new look repaints the page in a stepped wipe (`useLookWipe`). It ignores presses, Enter, Space and Esc until it lands, so one meant to hurry a box never chooses before its cat shows.
- Reduce motion stops or shortens all of it, but a drag still follows the finger. CSS uses the `still` variant, and Web Animations and counts check `useReducedMotion()`.
- Those two work out the setting separately, `still` from the `data-motion` that `useMotionSetting` writes on `<html>`, so change them together.
