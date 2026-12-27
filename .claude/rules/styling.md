---
paths:
  - "client/src/**/*.tsx"
  - "client/src/**/*.css"
---

# Styling

Clean, calm and professional, on a white page, with the cats as the pixel art (the cats, the mystery box with its peeking cat and the logo). Everything else is flat: furniture, icons and the kibble glyph. Look and feel come first, and less is more: small, dense type, with interface text at 12 to 15px. No UI component libraries. Build with Tailwind and the shared components in `components/common/`.

## Tokens and theming

- Every color, size and layer is a token: custom properties in `index.css`, mapped to classes by its `@theme`. Never hardcode hex in a component (no `bg-[#ABC]`), and use the type scale (`text-body`, `text-ui`, `font-mono text-stat`) rather than raw sizes where a role fits. The `design-tokens` skill lists them.
- The worn cat's look is ten custom properties (`constants/themes.ts`), set on `:root` by `useTheme`. The `design-tokens` skill lists where each goes.
- The only literal colors in `index.css` are the fixed tokens, the room's warm floor and its gray palette, the primary button's hover and pressed shades and its key hint, and Continue with Google.
- A translucent color is `color-mix` in an arbitrary value, like the block caret's `bg-[color-mix(in_srgb,var(--acc)_30%,transparent)]`. It's the one form the app uses, and it renders the same in every look.

## Visual language

- Nothing that reads as generated: no `·`, `•` or `∙` separators (use spacing, a comma, "with" or separate elements), no pills or `rounded-full`, no glass, `backdrop-filter` or blur, no gradients or glows, no sparkle icons or emoji, and no colored status dots or badges. A new best is said in words.
- The rarity stars (`RarityStars`) are the one deliberate colored mark: flat five point stars, one for common, two for rare and three for legendary, each rarity's color the same in every look. They sit 1px apart, 11px on cafe tiles and 12px elsewhere. The word follows 6px after wherever there's room (Siamese, two stars, Rare), as on the line under a cat's name (`RarityLine`), and tiles show stars alone with the word in their spoken name.
- Corners stop at 8px (`rounded`), with 6px rows and segments and 4px checkboxes and swatches. Shadows are `shadow-card`, `shadow-pop` and `shadow-modal`, with `shadow-raised` for a chosen Settings segment, and 1px outlines are inset shadows (`shadow-line`, `shadow-strong`, `shadow-tint`). Continue with Google keeps the look of Google's own button (`.gbtn`), as Google's branding asks, with 0.28px of letter spacing for Google's 0.25, since our font sets the words narrower.
- One filled button per screen: `Button` in `primary`, in ink. The rest are `secondary`, `ghost`, `danger`, or `dangerFilled`, the red fill a typed confirm's button takes once it's ready, which counts as the screen's filled one. Text links are `.lnk`.
- Icons (`Icon`, a 16 grid with round ends) only where they help a control read: icon-only buttons (`IconButton`), the search field, chevrons, ticks and the tab bar. Text buttons, menu rows and messages carry none. The kibble glyph (`KibbleIcon`) is a drawing of its own.
- Cards are `Card`. A cat always rests on a visible surface with its feet on the line: a card's top edge (`CatPerch`, whose clear border lies over the card's, since a 1px offset leaves a gap at 125% scaling), a hairline (`CatStand`) or the room's floor.
- Messages are `Message`, a line beside what it's about, with the title in `err` when something failed. A page's own message is a small white card (`NoticeCard`), at the top of the page, centered over the shelf on the typing screen.

## Components

The shared components in `components/common/` carry these sizes, so a screen uses them rather than restyling.

- **Buttons** (`Button`, `ButtonLink`), 8px corners and Lexend 500, in three least heights: `sm` 30px (11px at the sides, 13px type), `md` 36 (14, 13.5) and `lg` 42 (18, 14). Their `line-height: 1` is plain CSS, since `leading-none` would reach `sm`'s type too. Primary is the ink fill, secondary white with a 1px `line-strong` inset, ghost no fill in `ink-2`, danger `err` text with a 1px `--err-line` inset, and danger filled the `err` fill with white text. `full` runs one the width of its card, as the shop's buy button and a cat page's buttons do, and a phone's primaries run that wide too, apart from Done while choosing who's out. A key hint (`kbd`) inside a primary follows its label, as in Next test tab.
- **Header** (`DesktopBar`): 56px plus a 1px `rail-line` hairline, sticky, on the look's `rail`, its contents in the column: the logo, then Type, Cafe, Shop and Stats (the current one in `rail-ink` with a 2px `acc` underline under its label), then kibble and the profile cat, or Sign in. **A phone** gets a 52px top bar and a 64px tab bar with four 20px icons over 11px labels. Both go to 0.24 while a test runs, and a phone's stay there while it's paused.
- **Dropdown** (`Dropdown`): a 32px trigger (44 on a phone) with a 14px chevron, opening a 240px menu 6px below with 32px rows (44 on a touch screen), the chosen row on the tint with `acc-t` text and a check. On a phone the list is a sheet.
- **Checkbox** (`Checkbox`): a 14px box (18 on a phone) with 4px corners, filled `acc-t` with a white tick once checked, in a 32px row (44 on a phone) that is all hit area. `TickBox` draws the box alone, for a cafe tile's Out while choosing (14px on a phone too) and a picked starter card.
- **Segmented** (`Segmented`): a `wash-2` track with 2px padding and 28px segments (40 in a phone's sheet). The chosen one is the tint with `acc-t` text in test and filter controls, and raised white in Settings.
- **Tabs and search** (`Tabs`, `SearchField`): text tabs 22px apart with counts in Chivo Mono, the current one in ink, with no underline, pill or fill. The search field is a 240 by 30 underline (full width on a phone, and 44px tall there and on any touch screen).
- **Card** (`Card`): white, a 1px `line` border, 8px corners and `shadow-card`, positioned so a cat can perch on it.
- **Tip** (`.tip`): a few words in white `text-caption` on ink, like `Tooltip`'s, a cat's name in the cafe and the numbers on a result's chart and the key map.
- **Cat tile** (`CatTile`): the 2x sprite on a 52px hairline, the name in 12.5/500 and a 15px footer, 8px corners with a 1px `line` inset. Out is the tint with Out in `acc-t`, and a tile whose page is open, or whose cat waits for a seat, has a 2px `acc` ring. An unmet tile is the wash with the silhouette.
- **Account menu** (`AccountMenu`): 248px with 34px rows (44 on a touch screen, 48 in a phone's sheet), the avatar, name and email at its head, wrapped and never cut. It scrolls itself in a window too short for it, since it hangs from the sticky header.
- **Sheet** (`Sheet`): white with 8px top corners, a 36 by 4 grab bar, the title and a 44px Done, over a 0.30 scrim that fades as the sheet is dragged down.
- **The reveals** (`RevealShell`): the only modals, a 520px card over a 0.34 scrim that covers the whole window, with a cat at 4x on its top edge: a box's new cat, or the worn cat on a gift's. A gift's card sits higher (`tall`), its `tint` stage holding the gift's 120px tile (`GiftTile`, 112 on a phone) over flat `acc` rays (`GiftRays`), then the message in quotes and a quiet `text-label` button in place of a filled one.

## Typography

- Lexend sets the interface and Chivo Mono the typing words and every figure: stats, the timer, kibble, prices, odds and lengths. Numbers inside sentences stay in Lexend, but for a locked cat's price. Large figures are light (300). Chivo Mono's characters are all one width, so figures line up on their own.
- Sizes and spacing steps (`--spacing`) are in px, so a larger browser font size stretches neither, but a browser can still draw text larger, like Safari's Zoom Text Only. So a box whose words can wrap takes a least height (`min-h-9`) and a line height set by its size, never in px, and a row that can fill up wraps. A line that can wrap takes `text-pretty`, so it doesn't end on a lone word, or `text-balance` where Safari's `text-pretty` would add a line.
- Both faces are self-hosted from `public/fonts` as one variable file each with `font-display: block`, and `index.html` preloads them and Google Sans Flex, cut down to the letters Google's button uses.

## Interactive states

- Focus shows only from `:focus-visible`: a 2px accent outline 2px out, on buttons, tiles, tabs, links and avatars, drawn inside one that runs to an edge, like the header's places. Boxed fields and dropdown triggers take `.field-ring` instead: an ink line and a tint halo while focused or open. What focus only moves to, like a page's heading, `main`, a panel or a sheet, takes `focus:no-ring`, an outline only forced colors show. The search field's underline turns ink.
- Hover applies only where a fine pointer can hover, like a mouse (the `hover` variant in `index.css`, which its component classes take too): secondary, ghost and danger buttons and rows fill the wash, tabs go to ink and the header's places to its own ink, and a text link's underline darkens. Pressed darkens, with no movement or scale.
- Disabled is the wash with `ink-4` text and no outline, through `aria-disabled` where it must keep focus, and its label still says why.
- Selected is the tint with `acc-t` text, with its inset line on a chosen segment or a tile that's out and a check on a dropdown row, or a 2px accent ring (`shadow-picked`, `shadow-ring`). State lives in attributes: `aria-pressed`, `aria-expanded`, `aria-selected`, `checked`.
- Forced colors, like a Windows contrast theme, drop shadows and fills, so the `forced-colors` block in `index.css` gives what only those draw a system color or an outline, with its tokens on `body`, since Save image reads the look from `:root`. The chart's gridlines never take GrayText, bright in some themes, and a reveal's or a sheet's outline sits outside it, where a gift's stage can't cover it. A new control drawn that way joins it. What has to keep its own colors, like a look's swatches, opts out with `forced-color-adjust-none`.
- Print leaves out shadows, which a PDF from macOS shows as gray boxes, and the tab bar, which would cover every sheet's foot.

## Motion

- Pixel art moves in steps and never eases. Cats play their loop sheets on `step-end` keyframes (`cat-idle`, `cat-nap`), each from its own random point (`--d`), and their moves through Web Animations (`MovingCat`). The loops' durations in `constants/animations.ts` match the keyframes.
- Interface motion takes 200ms: a fade (`.fade`), like the header and a phone's bars going quiet during a test, the header's underline, which grows out from its middle as a place is picked (`nav-line`), and a sheet let go mid drag, which eases back to its rest or the rest of the way down (`useSheetDrag`). A page's message fades in over 240ms as it rises 4px, and one that comes to a page already open makes room as it does (`notice-in` and `notice-room`). It goes at once, and one held unseen, as on a sign in page, fades in once it shows.
- A gift's card rises as its scrim fades in, and each gift's beats play once as it comes on, with its claim going out alongside (`GIFT_BEATS` in `constants/animations.ts`): the tile pops as the cat cheers, the quantity counts up (`CountUp`), a flat glint sweeps the tile, and the message and hint fade in. A press skips to the whole card. As it closes the glyph flies to the header's kibble, which counts up to the new balance. Kibble everywhere else changes at once.
- A new look repaints the page in a pixel wipe (`useLookWipe`): a view transition whose stepped diamond grows from the cat it's from in 10 steps over 400ms. Under Reduce motion it's a 150ms fade, and without view transitions the look changes at once.
- Reduce motion (`on`, `off` or `device`) belongs to the device, kept in `localStorage` and written to `<html data-motion>` by `useMotionSetting`. CSS holds the cats, makes the fades, the header's underline and a message's entrance instant and shows a gift's card whole and still on it (the `still` variant in `index.css`), and Web Animations and counts check `useReducedMotion()`, so a gift lands in the header at once with no flight, and a sheet let go lands at once while its drag still follows the finger.
- Inline `style` is for what Tailwind can't express: sizes and places in art pixels times the scale, custom properties, seed colors and the caret's em sizes. Fixed values go in `className`.
