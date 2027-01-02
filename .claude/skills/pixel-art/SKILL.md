---
name: pixel-art
description: The art files and their layout, the scale each place draws at, and the rules cats move by. Read before adding a cat or other art, or changing how a cat looks or moves.
---

# Pixel art

`client/public/art/` holds pixel art for the cats, the mystery box and the logo, and flat SVG for the room. To change a piece, replace its file whole and keep its path. A new cat needs an id of lowercase letters only, every `<id>` file below, a line in `cats.ts` and in `themes.ts`, and a row in `schema.sql` with the same rarity and its look, which is `dark` if `deriveLook` gives it a dark header. `tsc` can't see the art or `schema.sql`, so check both by hand. The row reaches production before the client, so an open tab can unbox a cat it doesn't know, and the reveal still has to show it.

## Files

| Path | Layout, in art pixels |
|---|---|
| `cats/poses/<id>-sit.svg`, `-happy.svg`, `-walk.svg` | 32 by 32 |
| `cats/poses/<id>-sleep.svg` | 48 by 32 |
| `cats/loops/<id>.png` | 3 by 3 cells. The rows are idle, blink and nap |
| `cats/sheets/<id>.png` | 8 by 14 cells, a row for each tag in `cat.json` |
| `cats/sheets/fx.png` | 6 by 4 cells: `zzz`, `sparkle`, `heart` and `poof`, in one color |
| `cafe/*.svg` | A piece of furniture, as big as its place in the room (`ART` in `Prop.tsx`) |
| `cafe/naru-sasu-cuddle.png` | Two 84 by 32 frames, the two cats alone, drawn over `bed2` |
| `boxes/mystery.svg` | 40 by 36 |
| `silhouettes/sit.svg`, `brand/logo-mark.svg` | 32 by 32 |

- A cell is 64 by 40, with the pivot at its bottom center, under the head. A sitting or napping cat starts 16px in and 8px down, so the moving cat draws over exactly the box its still pose had.
- The sheet's rows are `idle`, `blink`, `tail-flick`, `stand`, `turn-left`, `turn-right`, `walk-left`, `walk-right`, `hop`, `stretch`, `doze`, `sleep`, `sleep-twitch` and `wake`. Every cat has all of them, with the same frames.
- One `cat.json` times every cat, and `fx.json` the effects. They're Aseprite's JSON with a `row` added to each tag. If a row the moves need is missing, `readSheet` refuses the file, and no cat plays a move but the poof.

## Drawing it

- Name a file with `art()` (`lib/art.ts`). Its URL carries a hash of the whole folder, so `client/serve.json` can have it cached for a year and a change still arrives with the next deploy.
- Without that long cache, Safari on an iPhone asks the server again at each change of frame and blanks the cat until it hears back.
- An `<img>` of art takes `hideBroken`, which hides a broken picture and keeps its name for a screen reader. It needs a `key` if its picture can change, or the next one stays hidden.
- `CatSprite` draws every cat that breathes, apart from the cuddle. Sit and nap play the loop sheet, and fall back to the still pose if it fails.
- The kibble glyph is drawn inline, so the paw on its bowl takes the accent.

## Scale

Pixel art is drawn at a whole number, with `image-rendering: pixelated`. Everything in the room is art pixels times one scale.

| Where | Scale |
|---|---|
| The room (`useRoomScale`) | 2x on a phone and below 1280px, 3x to 1920px, 4x past it |
| A reveal, a cat page's stage | 4x |
| Cafe tiles, `BoxRow`, a challenge player's box | 2x |
| The shop's card | 3x, or 2x under 360px, where three cats wouldn't fit |
| Any other cat on a card's edge or a hairline (`usePerchScale`) | 2x on a phone, 3x from desktop up |
| The profile cat, and the cat in a challenge's row | 1x, and 2x on Account |
| Save image's card | 6x |
| The logo, everywhere | 1x |

## How cats move

- Frames step with `step-end` and never tween. Each cat gets a random delay (`--d`), so a room doesn't breathe in unison.
- The head always faces you. Walking right has its own row, and nothing is ever flipped.
- A walk moves one art pixel a frame, so the paws never skate.
- Under Reduce motion every cat holds its first frame, plays no move and changes places in one step.
- Text and cats beside a stretch stay `BODY_REACH` clear of it. Cats up on the furniture never stir, since a stretch is longer than the tower's or the counter's top.
- The worn cat skips its stroll while boxes or a message are on the words card's shelf, or it would walk into them.

## Numbers that follow the art

Change these along with what they measure.

- `cat-idle` in `index.css` is `cat.json`'s timing as percentages: 1100 and 800ms three times, then a blink of 60, 100 and 60ms. `CAT_IDLE_MS` and `CAT_NAP_MS` repeat the loops' totals.
- `BODY_REACH` is how far a stretch goes past the sitting cat's box, and `HOP_HEIGHT` (`RevealShell`) how high a hop goes. `POOF_COVER_FRAME` is the frame of the poof that hides the cat.
- `Zzz` in `RoomCat` repeats the size and timing in `fx.json`.
- In `cafeLayout.ts`, `BED_START` and `TOWER_CAT_END` follow where the bed and the tower stand, so a phone's room opens with a whole cat in view. `LEAST_ROOM_FOR_SHELF_AND_BOXES` follows the bare room's bookshelf and boxes.

## Adding or changing a move

A move plays over a cat's pose through `MovingCat`, and `planMove` (`common/catMoves.ts`) lists its frames.

- Apart from the poof, it ends where the pose rests, so nothing jumps. One played in place starts with `walkBack`, since the last move may have been cut short anywhere.
- `LET_GO` hands a cat's spot and timing from one `MovingCat` to the next. So a move sets off from where the cat stands, measured from `data-room`, and a new scale, seat or layout carries it on and never starts it over.
- In a room the walk moves the `carrier`, the cat's link, so its name tag and focus ring go along.
- The same move never plays twice running. Take it away for a moment first, as `GiftReveal` does with a timer.
- A cat whose sheet fails plays no move but the poof, which needs only the loops and `fx.png`.
- `warm` loads a cat's sheet only once the cat itself is in, so its first move starts at once and no picture on screen waits for it. Leave it off a grid of cats.
- `Reveal` warms its cat while the box still shakes, or the hop would start late.
- The effects are masks, which load in CORS mode. So `loadImage` asks for `fx.png` that way too (`asMask`), or WebKit loads it again for every effect.

## Who sits where

- `CAFE_SPOTS` has a spot for each of the eight seats (`SEATS`), and a cat coming out takes the next one. When one goes home, the last cat with a spot walks over to its place, unless a waiting cat takes it.
- Naru and Sasu nap in the bed for two, and cuddle once both are in. Nobody takes their places, and whoever has the bed's own spot sits under the window meanwhile (`seatCafe`).
- The room draws its cats in order of id, outside the groups of furniture, so a change of seats never moves a cat's element. A moved element would restart its breath.
- A wider room gains furniture, but never a second window or bookshelf.
- On the words card a sitting cat stands 16 art pixels in from where its nap starts (`NAP_REACH`). Lying down stretches the body out to the right of the head, so this keeps the head still.
