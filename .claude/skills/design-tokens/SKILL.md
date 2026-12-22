---
name: design-tokens
description: The fixed tokens, the worn cat's ten look tokens and the rule that derives them for every cat, the type scale, corners, shadows, layers, the column and the room's pixel scale. Read before styling anything.
---

# Design tokens

Every value lives once, as a custom property in `client/src/index.css`, and the `@theme` at its top maps the ones classes use (`bg-wash`, `text-ink-3`, `shadow-card`). No hex in components: seed colors shown as swatches are data, set through `style`.

## Fixed colors

The page is white. These never change with the worn cat.

| Token | Tailwind | Role |
|---|---|---|
| `--ink` #1E1A17 | `ink` | Text, the primary button |
| `--ink-2` #4F4944 | `ink-2` | Body copy |
| `--ink-3` #6F6862 | `ink-3` | Secondary text and labels |
| `--ink-4` #A39C95 | `ink-4` | Quiet only: axes, units, disabled text, the accuracy figure. Never the only carrier of meaning |
| `--line-strong` #D9D3CC | `line-strong` | Control outlines, hairline floors, the chart's raw line |
| `--line` #ECE8E3 | `line` | Card borders |
| `--line-soft` #F4F1ED | `line-soft` | Dividers inside cards |
| `--wash` #F6F4F1, `--wash-2` #EFECE8 | `wash`, `wash-2` | Notes, unmet tiles, hovered rows and buttons, and disabled buttons (`wash`), and segmented tracks, pressed buttons and an avatar's initial (`wash-2`) |
| `--err` #B8352B | `err` | Wrong letters, a failed save, danger text. `--err-line` outlines the danger button, and `err-box` with `--err-box-line` draws the delete box |
| `--btn-bg` #1E1A17 | `.btn-primary` | The one primary button, in every look |
| `--rar-common`, `--rar-rare`, `--rar-legendary` | `rar-*` | The rarity stars: #857C75, #3D6FB6, #A86E0F |
| `--unmet`, `--unmet-floor` | `unmet`, `unmet-floor` | An unmet cat's silhouette and its floor |
| `--heat-2`, `--heat-2-ink` | `heat-2`, `heat-2-ink` | The key map's middle heat step (the first is the tint, the third the accent's text color) |
| `--scrim`, `--scrim-phone` | `scrim`, `scrim-phone` | Behind the reveals, and behind a phone's sheet. Never blurred |

## The worn cat's look

A look is ten custom properties, which `useTheme` sets on `:root` before paint. `index.css` starts from the gray one, `GUEST_LOOK`, worn before the first cat and by a guest. `useUi().previewCat` wears a cat's look for a moment (a starter box opening, the pick, the shop's reveal, a cat page's look under the pointer).

| Token | Role |
|---|---|
| `rail` | The header's and the phone bar's tint |
| `rail-line` | Their hairline, and the cafe band's lines |
| `rail-ink`, `rail-ink-2` | Header text: the current place and the others |
| `tint` | Selection: the chosen segment or dropdown row, a tile that's out, a cat page's stage, the kibble meter's track, a gift card's stage, and the cafe's wall. Also heat step 1, and the halo on a field or dropdown trigger while it's focused or open |
| `tint-line` | The selection's and heat step 1's 1px inset line, a cat page's and a gift card's stage line, a gift's tile border, the choosing bar's border, and the cafe's chair rail |
| `acc` | The caret, the chart's wpm line, the nav underline, the kibble glyph's pellets, progress (the countdown bar, the kibble meter, tough keys' bars), the picked ring, focus rings, a gift card's rays at 10%, and a cat's Zs, sparkles and heart |
| `acc-t` | Accent text: New best, the countdown, Out and Waiting on tiles, the checked checkbox, the chosen segment's and dropdown row's text, the tab bar's current icon, heat step 1's letters, and heat step 3 with white letters |
| `cat-bg` | The profile avatar's backing |
| `untyped` | Words not typed yet |

The page stays light in every look. A dark cat only darkens the header.

### Deriving a look

`constants/themes.ts` holds every cat's six seed colors (`SEEDS`: bg, panel, ink, sub, acc and blush, in the swatches' order), the four looks tuned by eye (Miso, Soot, Juniper and Pepper), and the rule for the rest (`deriveLook`), whose colors `lib/color.ts` mixes and measures:

1. `acc` is the seed accent. With its luminance at 0.2 or more the tints are 14% (`rail`), 10% (`tint`), 30% (`tint-line`) and 20% (`cat-bg`) of it over white, and below 0.2 they're 8, 6, 20 and 12%. `rail-line` is 24% (or 16%) of it over white, then 3% toward ink.
2. `acc-t` steps from the accent toward ink in 1% steps until it reads at 4.5 to 1 on white and on the tint.
3. A dark cat (seed bg luminance under 0.05) gets a dark header: `rail` is 6% white over its bg, `rail-line` 10% white over that, `rail-ink` #F4EEE6, `rail-ink-2` #B9B2AA stepped lighter until it reads, and `cat-bg` 6% white over the rail.
4. Otherwise `rail-ink` is ink and `rail-ink-2` starts 70% of ink over the rail and steps on until it reads.
5. `untyped` is #AAA19A in every derived look.

A tuned value wins where it differs from the rule. Every look's `acc-t` and `err` read at 4.5 to 1 on the page and on its tint, and its `rail-ink-2` on its rail.

## Type

**Lexend** sets the interface (`font-sans`, the default) and **Chivo Mono** the typing words and every figure (`font-mono`, light at large sizes, with a plain zero). Both are one variable woff2 each in `client/public/fonts`, Latin only, `font-display: block`. Google Sans Flex sets only Continue with Google. No pixel font and no font picker.

The scale is the theme's `--text-*` tokens (each role sets size, line height, tracking and weight):

| Class | Size | Use |
|---|---|---|
| `text-title` | 26/500 | Page titles |
| `text-headline` | 24/500 | A new cat, This page wandered off, A gift for you |
| `text-reveal` | 34/500 | The reveal's name |
| `text-name` | 24/500 | A cat page's name |
| `text-section` | 17/500 | Section heads |
| `text-message` | 15.5/500 | A message's title, like Three cats are waiting for you. |
| `text-body` | 14 | Bios, settings rows, prose |
| `text-ui` | 13.5 | Buttons, tabs, dropdowns, checkboxes |
| `text-small` | 13 | Meta lines, the kibble line, notes |
| `text-label` | 12.5 | Figure labels, help text |
| `text-caption` | 12 | Legends, fine print |
| `text-eyebrow` | 12.5/500 | Section labels, with `uppercase` |
| `text-wordmark` | 18/600 | typurr, 17 in a phone's top bar |
| `font-mono text-result` | 64/300 | wpm and accuracy (52 on phones) |
| `font-mono text-stat`, `text-price`, `text-count` | 34, 36 (32 on phones), 22/300 | Stats cards, prices, Account's counts |
| `font-mono text-timer`, `text-figure`, `text-odds`, `text-axis` | 20, 17, 18, 10.5 | The countdown, results facts, odds, chart axes |

Numbers inside sentences stay in Lexend. Chivo Mono sets every character at the same width, so its figures line up in columns on their own.

## Shapes, shadows and layers

- Corners stop at 8px: `rounded` (8) for buttons, fields, cards, tiles, menus and a sheet's top, `rounded-sm` (6) for segments, menu and dropdown rows and keys, `rounded-xs` (4) for checkboxes, swatches and `kbd`, `rounded-2xs` (2) for thin bars like the meter, the grab bar and the nav underline, and `rounded-px` (1) for the caret and the charts' legends. No pills.
- Shadows are three: `shadow-card` (always with a 1px `border-line`, or `tint-line` on a gift's tile and the choosing bar), `shadow-pop` (menus and tips, with `shadow-menu` adding its hairline ring) and `shadow-modal` (the reveals and sheets). 1px outlines that take no room are inset shadows: `shadow-line`, `shadow-strong`, `shadow-tint`. They share names with colors and win over them, so `shadow-tint` is always the outline, never a shadow's color. `shadow-picked` is a selected tile's 2px accent ring, `shadow-ring` the chosen avatar's, and `shadow-raised` lifts the chosen segment in Settings. No gradients, glows or blur.
- Layers (`z-*`): `perch` 2, `tip` 5, `dropdown` 10, `header` 20, `modal` 40, `scrim` 45, `sheet` 50.

## The column and the room

- Every page aligns to one column, `--col` = `min(1200px, 100% - 2 × --gutter)`, with 24px gutters (20 on a phone) widened to a notch's safe area. `w-col` uses it, `PageLayout` puts `main` on it, and `.bleed` lets something run to the window's edges, as the Cafe's room band does.
- One breakpoint, `md` 768px: the header on top and no tab bar from there up.
- One room, one pixel scale (`useRoomScale`): 2x below 1280px and on phones, 3x to 1920px, 4x past it. The room's wall takes the look's tint, its floor stays warm (`.room`), and before the first cat it's all gray (`.room-gray`). A cat outside the room, on a card's top edge or a hairline, takes `usePerchScale`: 3x from desktop up and 2x on a phone. The reveals' cats and a cat page's stage are 4x, tiles 2x, and the shop's card keeps 3x on a phone, 2x under 360px.
