---
name: design-tokens
description: Every color, type, corner, shadow and layer token, and the rule that derives each cat's look. Read before picking a value or changing a look.
---

# Design tokens

Looks live in `client/src/constants/themes.ts` and everything else in `client/src/index.css`. `.claude/rules/styling.md` says how to use them.

## Fixed colors

These never change with the worn cat. A token's class drops the dashes, like `text-ink-2` or `bg-wash`. `--page`, `--btn-bg`, `--btn-fg`, `--err-line` and `--err-box-line` have none, so they're used through `var()`.

| Token | Value | For |
|---|---|---|
| `--page`, `--surface` | #FFFFFF | The page, and what sits on it |
| `--ink` | #1E1A17 | Text |
| `--ink-2` | #4F4944 | Body copy |
| `--ink-3` | #6F6862 | Secondary text and labels |
| `--ink-4` | #A39C95 | Quiet text: axes, tab counts, a list's group names, disabled, the accuracy figure |
| `--line-strong` | #D9D3CC | Control outlines, a page's message, hairline floors, the chart's raw line |
| `--line` | #ECE8E3 | Card borders |
| `--line-soft` | #F4F1ED | Dividers inside a card |
| `--wash` | #F6F4F1 | Notes, unmet tiles, and hovered or disabled controls |
| `--wash-2` | #EFECE8 | Segmented tracks, pressed buttons, an avatar's initial |
| `--err` | #B8352B | Wrong letters, failures and danger text. `--err-line` outlines the danger button, and `--err-box` and `--err-box-line` draw the delete box |
| `--btn-bg`, `--btn-fg` | #1E1A17, #FFFFFF | The primary button |
| `--rar-common`, `--rar-rare`, `--rar-legendary` | #857C75, #3D6FB6, #A86E0F | The rarity stars |
| `--kibble` | #C8833F | The kibble glyph, with `-light`, `-dark`, `-shine`, `-edge` and `-deep` (inside the bowl) |
| `--unmet`, `--unmet-floor` | #E4DED6, #DDD6CE | An unmet cat's silhouette and its floor |
| `--heat-2`, `--heat-2-ink` | #F7D9BE, #7A3D17 | The key map's middle step. The first is the tint and the third is `acc-t` |
| `--scrim`, `--scrim-phone` | 34% and 30% ink | Behind a reveal, and behind a phone's sheet |

- Shadows aside, the only other literal colors in `index.css` are the room's, the primary button's hover, press and key hint, and Continue with Google.
- The room's wall takes the look's tint, over a floor that stays warm (`.room`). While no cat is worn it's all gray (`.room-gray`).

## The worn cat's look

A look is ten custom properties that `useTheme` sets on `:root` before paint. A guest, or a player with no cat yet, wears the gray `GUEST_LOOK`, whose `rail` is also `index.html`'s `theme-color`. `useUi().previewCat` wears a cat's look for a moment.

| Token | For |
|---|---|
| `rail`, `rail-line` | The header's tint and its hairline, which also edges the cafe's room |
| `rail-ink`, `rail-ink-2` | Header text: the current place, and the others |
| `tint` | A chosen segment or row, a tile that's out, a cat's or a gift's stage, a focused field's halo, the key map's first step |
| `tint-line` | The 1px line around a tint |
| `acc` | The caret, the chart's wpm line, progress bars, focus and picked rings, the nav underline, the cats' effects |
| `acc-t` | Accent text, like New best and the countdown, a checked box, the key map's third step |
| `cat-bg` | Behind a profile cat |
| `untyped` | Words not typed yet |

### Deriving a look

`themes.ts` holds six seed colors a cat (`SEEDS`: bg, panel, ink, sub, acc and blush, in the swatches' order). Miso, Soot, Juniper and Pepper have whole looks tuned by eye (`TUNED`), and `deriveLook` makes the rest:

1. `acc` is the seed's accent. The tints are shares of it over white, and lighter for a dark accent:

   | Accent's luminance | `rail` | `tint` | `tint-line` | `cat-bg` | `rail-line` |
   |---|---|---|---|---|---|
   | 0.2 or more | 14% | 10% | 30% | 20% | 24%, then 3% ink |
   | Under 0.2 | 8% | 6% | 20% | 12% | 16%, then 3% ink |

2. `acc-t` steps from the accent toward ink, 1% at a time, until it reads at 4.5 to 1 on white and on the tint.
3. A dark cat (a seed bg under 0.05 luminance) gets a dark header. `rail` is 6% white over its bg, `rail-line` 10% white over that and `cat-bg` 6%. `rail-ink` is #F4EEE6, and `rail-ink-2` is #B9B2AA, lightened until it reads.
4. For any other cat `rail-ink` is ink, and `rail-ink-2` starts at 70% ink over the rail and darkens until it reads.
5. `untyped` is #AAA19A.

Every look, tuned or not, keeps `acc-t` and `err` at 4.5 to 1 on the page and on its tint, and `rail-ink-2` on its rail.

## Type

Lexend is `font-sans`, the default, and Chivo Mono is `font-mono`. A role sets the size, line height, tracking and any weight below, though `text-phone` sets only the size. Text with no role on it or around it is 14px.

| Class | Size | For |
|---|---|---|
| `text-title` | 26/500 | Page titles |
| `text-headline` | 24/500 | What a card or a page has to say, like not found |
| `text-reveal` | 34/500 | The name in a reveal |
| `text-name` | 24/500 | A cat page's name |
| `text-section` | 17/500 | Section heads |
| `text-message` | 15.5/500 | The title over a line or two |
| `text-phone` | 15 | A phone's checkboxes, sheet rows and Done |
| `text-body` | 14 | Bios, settings rows, prose |
| `text-ui` | 13.5 | Buttons, tabs, dropdowns, checkboxes |
| `text-small` | 13 | Meta lines, the kibble line, notes |
| `text-label` | 12.5 | Figure labels, help text |
| `text-caption` | 12 | Legends, tips, fine print |
| `text-eyebrow` | 12.5/500 | Settings' section labels, with `uppercase` |
| `text-wordmark` | 18/600 | typurr, 17 in a phone's top bar |
| `text-result` | 64/300 | wpm and accuracy, 52 on a phone |
| `text-price` | 36/300 | The shop's price, 32 on a phone |
| `text-stat` | 34/300 | Stats' cards |
| `text-count` | 22/300 | Account's counts |
| `text-timer` | 20 | The countdown |
| `text-odds` | 18 | The shop's odds |
| `text-figure` | 17 | A result's smaller figures |
| `text-axis` | 10.5 | Chart axes |

From `text-result` down, a role goes with `font-mono`.

The fonts are self-hosted in `client/public/fonts` and preloaded in `index.html`.

- Lexend (400 to 600) and Chivo Mono (300 to 500) are one variable file each, Latin only. For another weight, cut Google Fonts' Latin file again: `fonttools varLib.instancer lexend.woff2 wght=400:600 -o client/public/fonts/lexend.woff2`.
- Google Sans Flex holds only the letters in Google's button, so a new label there needs it cut again too.

## Corners, shadows and layers

| Corner | px | For |
|---|---|---|
| `rounded` | 8 | Buttons, fields, cards, tiles, menus, a sheet's top |
| `rounded-sm` | 6 | Segments, menu and dropdown rows, keys |
| `rounded-xs` | 4 | Checkboxes, swatches, `kbd` |
| `rounded-2xs` | 2 | Thin bars, like the meter and the nav underline |
| `rounded-px` | 1 | The caret, a chart's legend |

| Shadow | For |
|---|---|
| `shadow-card` | A card, always with a 1px border |
| `shadow-menu` | A menu or a popover, `shadow-pop` with a hairline ring |
| `shadow-pop` | A tip |
| `shadow-modal` | A reveal or a sheet |
| `shadow-raised` | The chosen segment in Settings |
| `shadow-line`, `shadow-strong`, `shadow-tint` | 1px inset outlines that take no room |
| `shadow-picked`, `shadow-ring` | The 2px accent ring of a selected tile, and of the chosen avatar |

The outlines share names with colors and win over them, so `shadow-tint` is always the outline and never a shadow's color.

Layers, from the bottom: `z-perch` 2, `z-tip` 5, `z-dropdown` 10, `z-header` 20, `z-modal` 40, `z-scrim` 45, `z-sheet` 50. The cafe's room is isolated, so its cats' own layers never meet these.
