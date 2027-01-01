---
name: pixel-art
description: The sprite and loop sheets, how cats breathe and move in the app (every cat's full sheet, the moves, the cafe's walks, poofs and stirs, the effects), and whole number scales. Read before adding art or changing how a cat moves.
---

# Pixel art

The art the app ships lives in `client/public/art/`: pixel art for the cats, the mystery box and the logo, and flat SVG for the room. Art is data, so a change replaces a file whole and keeps its path. Code names a file with `art()` (`lib/art.ts`), whose URL carries a hash of the whole folder that the build bakes in, so a changed file arrives with the next deploy however long the old one is cached. A browser reuses it without asking the server, as Safari on an iPhone otherwise does whenever a cat's frame changes, blanking the cat until it hears back. An `<img>` of art takes `hideBroken`, so one that fails to load shows nothing rather than a broken picture, keeps its name for a screen reader, and takes a `key` if its picture can change, so the next still shows.

## Files (`client/public/art/`)

- `cats/poses/<id>-sit.svg`, `-happy.svg`, `-walk.svg` (32 by 32) and `-sleep.svg` (48 by 32): every cat's still poses.
- `cats/loops/<id>.png`: a 3 by 3 sheet of 64 by 40 cells. Row 0 is idle (breathing), row 1 a blink, row 2 the nap with its breath. A sitting sprite and a nap both sit 16px in and 8px down in a cell, so the animated cat draws over exactly the box its still pose had.
- `cats/sheets/<id>.png`: every cat's full sheet, 14 rows of 64 by 40 cells (512 by 560), with the pivot at the bottom center under the head, all with the same rows: `idle`, `blink`, `tail-flick`, `stand`, `turn-left`, `turn-right`, `walk-left`, `walk-right`, `hop`, `stretch`, `doze`, `sleep`, `sleep-twitch` and `wake`. One timing file covers them all, `cat.json` (Aseprite's format, any one cat's export renamed), which names each row as a frame tag and times each frame, and the moves take their timing from it. `fx.png` and `fx.json` (384 by 160) hold the shared effects in four rows, `zzz`, `sparkle`, `heart` and `poof`, drawn in one color with the same cell and pivot.
- `cafe/`, `boxes/`, `silhouettes/` and `brand/`: the room, the mystery box, an unmet cat's outline and the logo. Each piece of the room's furniture is its footprint in art pixels (`window` 40 by 38, `bed2` 100 by 26, and the wide room's `wallshelf`, `clock`, `lamp`, `armchair` and `sidetable`), and only Naru and Sasu's cuddle is pixel art: `naru-sasu-cuddle.png`, two 84 by 32 frames side by side, the two alone, which lie over `bed2`. `boxes/mystery.svg` is the pixel mystery box (40 by 36), a gray cat's head and paws over its rim, which `MysteryBox` draws. The kibble glyph is drawn inline (`KibbleIcon`, and `KibbleBowl` in full for a gift's tile), so the paw on its bowl takes the look's accent.

## Animation

- Idle runs 1100ms and 800ms three times, then the blink at 60, 100 and 60ms, 5920ms in all. The nap is 1400ms each way, and so is the cuddle, Sasu breathing in and then Naru.
- Frames step with `step-end`, never tween, and each cat gets its own `--d` delay so a room doesn't breathe in unison.
- Sitting and napping cats, other than the profile cat and the one on `Broken`, which are stills, play their loop sheet through `CatSprite` (`.cat-anim` with `.cat-sit` or `.cat-nap` in `index.css`), and show their still pose if it fails to load. Cheering and walking are still poses, and the cat sits until theirs has loaded.
- Reduce motion (the setting or the device) holds every cat on its first frame and plays no move, so a cat rests in its pose on its spot, in one step from wherever a move had taken it. In the cafe a cat comes out and changes seats in one step, one sent home is gone at once with no poof, and nobody stirs.

## Moves

`CatSprite` takes a `move` (`common/catMoves.ts`) that plays over its pose and comes to rest in it, through `MovingCat`: one 64 by 40 cell drawn over the pose's box (16 art pixels left, 8 up), stepped by Web Animations through keyframes with `step-end`, each frame held for its own time.

- A walk moves the cat one art pixel on each frame (a `translate` at the scale), sideways and toward or away from the wall at once, so the paws never skate. In a room it moves the `carrier` that `RoomCat` passes, the cat's link or place, so a link's tag and focus ring go with it.
- Every move sets off from where the cat stands as it begins, so it never jumps: read off what walks as the move before lets go, whether that one was cut short or showed a still frame, and measured in the room (`data-room`) when the new move's place is somewhere else. With nothing to take over from, it sets off from the `from` it's given, as a cat leaving its seat does.
- A walk from where a cat stood, anywhere but its place, stands and turns first and last, and a move played in its place walks back there first.
- A new scale or carrier carries a move on rather than starting it over, and so does the same move drawn again in another layout, as across 768px, which stays played once it has.
- A move that ends calls `onMoved`, and the cat rests in its pose. The head always faces you: walking right plays its own row and nothing is ever flipped.

| Move | Where | What plays |
| --- | --- | --- |
| `walkIn` | A cat ticked out or moved to another seat (`useCafeWalks`) | 24 pixels in from the right, mid stride, along the floor in front when its spot is up on the furniture. A cat whose seat moves walks over along the floor from its old spot's floor to its new one's, standing and turning at each end, and on to the newest spot from where it stands if its seat moves again. Naru and Sasu walk into their own halves of the bed for two |
| `poof` | A cat sent home (`useCafeWalks`) | The poof from `fx.png` over the cat where it is, in gray (`--ink-3`), centered on a nap too. The cat shows for the poof's first two frames and is gone from the third, the cover frame. 470ms |
| `stretch`, `strollLeft`, `strollRight` | A cafe cat getting up for a moment (`CafeRoom`), and the worn cat on the words card before a test (`stretch` and `strollLeft`, `WornCat`) | The stretch as on a rough test, or stand, turn, 8 to 16 pixels of walk, turn, stand, then the same back, resting sitting |
| `tailFlick` | The worn cat on the words card before a test, most often (`WornCat`) | The sheet's tail flick, resting sitting |
| `doze` | The worn cat on the words card as a test starts (`WornCat`) | Doze, then the nap |
| `cheer` | A new best, on the results card, and the winner's cat on a challenge's, or the other player's when you win with no cat | A breath, then the hop with sparkles, then sitting again |
| `giftCheer` | Each gift landing on its card (`GiftReveal`) | The same hop with sparkles as the gift's tile pops, 200ms in, then sitting again. A timer starts it, since a second cheer plays only once the cat has sat between |
| `stretch` | A rough test, on the results card | A breath, stand, turn, the stretch, turn, stand, then sitting again |
| `slowBlink` | Any other result, on the results card, and now and then on the words card | A breath, then the blink held 300, 900 and 300ms with a heart |
| `hop` | Out of a box, onto the reveal's card (`Reveal`) | The hop, resting in the cheering pose |

- A cat whose sheet fails to load, or stalls past `API_TIMEOUT_MS`, rests in its pose and plays no move but the poof, and its sheet is asked for again the next time it's drawn in the room or on the words card.
- Effects come from `fx.png`: sparkles with the cheer and a heart with the slow blink, in the look's accent, and the poof in gray (`--ink-3`), through a mask (`.cat-fx`). A cat napping in the bed has the Zs over its far shoulder, whether in the bed's own seat or Naru or Sasu in his half, and the cuddle's rise from Sasu's back, where theirs meet: the zzz row's three frames in the accent, 700ms each (`Zzz` in `RoomCat`), held on the first under Reduce motion.
- The cats in the cafe's room and the worn cat before a test are `warm`: what their moves need starts loading once the cat itself is in (`warmSheet`), so the first one plays at once without holding up the pictures on screen. That's the cat's sheet, `cat.json` and the effects. Any other cat loads them as its first move starts, so one ticked out stands where it sets off from until they're in, and the cafe's grid loads no sheets. Under Reduce motion, which plays no move, a cat on screen loads none of it ahead. The effects' image loads in CORS mode, as their mask asks for it, so WebKit draws every effect from that one copy rather than loading it again. The reveal warms its cat during the wiggle, so the hop draws from the first frame out.

## The words card

- The worn cat stands on the words card's top edge (`WornCat`). Lying down stretches the body out to the right of the head, which stays put, so the nap's box stands at the card's inset (32px, 16 on a phone and 8 under 336px) and a sitting cat stands 16 art pixels further in, its head over the napping cat's, and the doze never jumps.
- Before a test it sits and breathes, and every 6 to 12 seconds it stirs through the same `useStirs` as the cafe: a tail flick half the time, else a slow blink, a stretch or a stroll to the left and back, which all stay on the card. While the starter boxes, the letters being practiced, a challenge's invite or a rematch's words are on the shelf it skips the stroll, so it never walks into them or their buttons. At a test's first key it dozes off, and it naps through a pause and a test left alone, until the results or the next test.
- On a challenge the sender's cat sits at the start of the shelf, on the card too, and goes quiet with it. A player with no cat has one mystery box there, and in place of their cat on the result.
- On the results card it stands at the start and reacts by the reaction rules (`Results/reaction.ts`), then sits again. A challenge's card has a cat over each half, yours first, and each reacts by the same rules, its player's win counting as a new best. When you win with no cat of your own, theirs cheers in its place. A cat's line keeps clear of how far the move reaches, as the stretch does past the sitting cat's box.

## The cafe

- Each seat has a spot (`CAFE_SPOTS` in `Room/cafeLayout.ts`). Naru and Sasu nap in their own halves of the bed for two whenever they're out, and curl up together (the cuddle) while both are and neither is on its way. While either has the bed, the cat whose seat is the bed's sits under the window instead (`seatCafe`). Nine cats can be out until the account is read again, as after a change on another device, and a cat with no spot waits.
- A cat ticked out walks in to the next seat. One sent home poofs out where it is, and the last cat with a spot of its own walks over to its seat, unless a waiting cat takes it and walks in instead. Nobody takes Naru's or Sasu's seat, but once both are home, a cat under the window walks over to the bed and a waiting cat takes its spot. A refused change puts the seats back, walking a cat back to its spot. A cat still poofing out in its spot that comes back to it just stays, and one that comes back to another walks in afresh. One poofing out on its way somewhere walks on from where it stood.
- The cats are drawn over all the furniture, one nearer the front of the floor over those behind it, their elements in order of id so no seat change moves one, since a moved element restarts its breath, and placed across the room from where `fitCafe` puts each group in whole art pixels, so a walk crosses from group to group. From 700 art pixels wide the room gains a wall shelf with a clock and a lounge corner, never a second window or bookshelf.
- Before the first cat the three starter boxes (`MysteryBox`) stand in front of the rug and the bed (`BOX_SPOTS`), or in a row on a bare room's rug where the whole room won't fit, taking the bookshelf's place in a room too narrow for both. While the first opens in its reveal, the two left wait where they stood, as on the words card's shelf.
- Every 20 to 45 seconds one awake cat on the floor in its spot gets up for a moment (`useStirs` in `CafeRoom`): it stretches, where the stretch stays in the room, or strolls toward the middle of its stretch of the room and back, unless that runs into a cat beside it. Cats up on the furniture stay put, since the stretch reaches past the tower's and the counter's tops, and nappers never stir. Nobody stirs as the cafe opens, while Reduce motion is on or the tab is hidden, or while a cat walks or poofs, so a cat that loses its spot mid walk drops the walk, which it isn't drawn to finish.

## Scale

Pixel art is drawn with `image-rendering: pixelated`. The room is 2x below a 1280px window and on phones, 3x to 1920px and 4x past it (`useRoomScale`), and a cat outside the room, on a card's edge or a hairline, takes `usePerchScale`: 3x from desktop up and 2x on a phone. A reveal's box and cat and a cat page's stage are 4x, tiles, a row of starter boxes (`BoxRow`) and a challenge player's box are 2x at every width, the logo is 1x, and the profile cat is 1x in the header and the menu and 2x on the Account page. The shop's card holds its box and cats at 3x on a phone too, and 2x under 360px, where three cats wouldn't fit. The shop before the first cat keeps the room's own scale.
