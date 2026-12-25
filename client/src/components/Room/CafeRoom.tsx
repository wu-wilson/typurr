import React, { useContext, useRef } from 'react';

import { BARE_CAFE, BARE_SHELF_ROOM, BED, BOX_SPOTS, CUDDLE, fitCafe, PAIR, PAN_START, seatCafe, stirsAt, walkPlace } from './cafeLayout';
import { placeStyle, RoomContext } from './place';
import { Prop } from './Prop';
import { Room } from './Room';
import { RoomCat, Zzz } from './RoomCat';
import { RoomLink } from './RoomLink';
import { ScrollMarks } from './ScrollMarks';
import { MYSTERY_BOX_SIZE, MysteryBox } from '../common/MysteryBox';

import { useBreakpoint } from '../../hooks/useBreakpoint';
import { useCafeNav } from '../../hooks/useCafeNav';
import { useCafeWalks } from '../../hooks/useCafeWalks';
import { useElementWidth } from '../../hooks/useElementWidth';
import { useImageStatus } from '../../hooks/useImageStatus';
import { useReducedMotion } from '../../hooks/useMotion';
import { useRoomScale } from '../../hooks/useRoomScale';
import { useStirs } from '../../hooks/useStirs';
import { usePlayer } from '../../store/player';

import { art } from '../../lib/art';

import { catName } from '../../constants/cats';

import type { CafeSpot, CatPlace, PlacedGroup } from './cafeLayout';
import type { Place } from './place';
import type { RoomLinkTarget } from './RoomLink';
import type { Offset } from '../common/catMoves';
import type { StirCandidate } from '../../hooks/useStirs';

/** Naru and Sasu's cuddle: two frames side by side, Sasu breathing in, then Naru, and a frame's size in art pixels. */
const CUDDLE_SHEET = { src: art('cafe/naru-sasu-cuddle.png'), width: 84, height: 32 } as const;

/** The wait between one cat getting up and the next (ms). */
const STIR_EVERY = { least: 20_000, most: 45_000 };

/**
 * The bed for two: empty, or with Naru and Sasu curled up in it, linking to Naru's page.
 * @param props - The cuddle's link, or null for the empty bed
 * @returns The bed, and the pair breathing in turn with their Zs, held on their first frame under Reduce motion
 */
const Bed: React.FC<{ cuddle: RoomLinkTarget | null }> = ({ cuddle }) => {
  const scale = useContext(RoomContext);
  return (
    <>
      <Prop art="bed2" {...BED} />
      {cuddle && (
        <RoomLink label="Naru and Sasu napping together in the bed" style={placeStyle(CUDDLE, scale, CUDDLE_SHEET.width)} {...cuddle}>
          <span aria-hidden="true" className="cat-anim cat-cuddle" style={{ width: CUDDLE_SHEET.width * scale, height: CUDDLE_SHEET.height * scale }}>
            <i style={{ backgroundImage: `url(${CUDDLE_SHEET.src})` }} />
          </span>
          {/* Sasu's nap starts the sheet, so the Zs over his back rise where their backs meet. */}
          <Zzz scale={scale} />
        </RoomLink>
      )}
    </>
  );
};

/**
 * The starter boxes at their spots, a gray cat peeking from each, in their own colors in the gray room too.
 * @param props - Their spots, in art pixels
 * @returns The boxes
 */
const Boxes: React.FC<{ spots: Place[] }> = ({ spots }) => {
  const scale = useContext(RoomContext);
  return spots.map((spot, index) => (
    <MysteryBox key={index} scale={scale} style={placeStyle(spot, scale, MYSTERY_BOX_SIZE.width)} />
  ));
};

interface CafeRoomProps {
  /** Cat ids out in the cafe, in seat order. Left out with nobody to seat, before the first cat. */
  cats?: string[];
  /** How many starter boxes stand in it before the first cat, from the first of their spots. */
  boxes?: number;
}

/**
 * The cafe's room band across the whole window: flat furniture, and the cats who are out settled into their spots.
 * @param props - The cats out, each a link to its page, and how many starter boxes stand in it
 * @returns The band, showing more of the room on a wider screen, and panning sideways with pan marks under it where the
 *   room is wider than the screen
 */
export const CafeRoom: React.FC<CafeRoomProps> = ({ cats, boxes = 0 }) => {
  const bandRef = useRef<HTMLDivElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const scale = useRoomScale();
  const phone = useBreakpoint() === 'phone';
  const gray = usePlayer((state) => state.worn === null);
  const still = useReducedMotion();
  const available = useElementWidth(bandRef) / scale;
  const { groups, width } = fitCafe(available);
  const out = cats ?? [];
  const { pair, seated } = seatCafe(out);
  const { open } = useCafeNav();
  // Before the first cat, the room is one screen wide wherever the whole room won't fit, so it never pans. Before the
  // first measure the room is taken to fit, so a wide screen never draws the narrow room first.
  const bare = cats === undefined && (phone || (available > 0 && width > available));
  const pans = !bare && available > 0 && width > available;
  // A cat's page opens the way its tile opens it, so the cafe keeps its place, and closing it or going back puts focus
  // back on the cat here.
  const linkTo = (id: string, tag = catName(id)): RoomLinkTarget => ({ to: `/cafe/${id}`, tag, onOpen: () => open(id, { byRoom: true }) });
  // A spot's place in the room, and the floor a cat walks along to it, in art pixels from the room's left edge.
  const groupOf = (spot: CafeSpot): PlacedGroup => groups.find((group) => group.id === spot.group) ?? groups[0];
  const inRoom = (spot: CafeSpot, place: CatPlace): CatPlace => ({ ...place, left: groupOf(spot).x + place.left });
  const floorOf = (spot: CafeSpot): CatPlace => inRoom(spot, walkPlace(spot));
  const between = (from: CafeSpot, to: CafeSpot): Offset => {
    const [start, end] = [floorOf(from), floorOf(to)];
    return { x: start.left - end.left, y: (start.bottom ?? 0) - (end.bottom ?? 0) };
  };
  const { walks, end } = useCafeWalks(out, seated, still, between);
  // The pair's picture loads once either is out, so it's there as the other joins him.
  const { status: cuddleArt } = useImageStatus(out.some((id) => PAIR.includes(id)) ? CUDDLE_SHEET.src : '');
  // The pair curl up together once neither is on its way. Until then, or when their picture didn't load, each naps in his
  // half of the bed.
  const cuddle = pair && cuddleArt !== 'failed' && !walks.some((walk) => PAIR.includes(walk.id)) ? linkTo('naru', 'Naru and Sasu') : null;
  const candidates: StirCandidate[] = seated.flatMap(({ id, spot }) => {
    const moves = walks.some((walk) => walk.id === id) ? [] : stirsAt(spot, seated, groupOf(spot), Math.max(available, width));
    return moves.length > 0 ? [{ id, moves }] : [];
  });
  // Now and then one of them gets up for a moment, though never while a cat walks or poofs.
  const { stir, settle } = useStirs(candidates, still || walks.length > 0, STIR_EVERY);

  const cat = ({ id, spot }: { id: string; spot: CafeSpot }): React.ReactNode => {
    const walk = walks.find((each) => each.id === id);
    // A cat sent home poofs out where it was drawn, in its spot or on its way there.
    if (walk?.way === 'home') {
      return (
        <RoomCat
          key={id}
          id={id}
          pose={walk.walking ? 'walk' : spot.pose}
          move="poof"
          onMoved={() => end(id, 'home')}
          label={`${catName(id)} going home`}
          {...(walk.walking ? floorOf(spot) : inRoom(spot, spot.place))}
        />
      );
    }
    if (walk?.way === 'in' || walk?.way === 'over') {
      const from = walk.way === 'over' ? walk.from : undefined;
      return (
        <RoomCat
          key={id}
          id={id}
          pose="walk"
          move="walkIn"
          from={from}
          onMoved={() => end(id, walk.way)}
          label={`${catName(id)} ${from ? 'changing spots' : 'walking in'}`}
          link={linkTo(id)}
          {...floorOf(spot)}
        />
      );
    }
    if (cuddle && PAIR.includes(id)) return null;
    const move = stir?.id === id ? stir.move : undefined;
    return (
      <RoomCat
        key={id}
        id={id}
        pose={spot.pose}
        move={move}
        onMoved={move ? settle : undefined}
        zzz={spot.zzz}
        label={`${catName(id)} ${spot.doing}`}
        link={linkTo(id)}
        {...inRoom(spot, spot.place)}
      />
    );
  };
  // Everyone in the room, by name, an order no change of seats moves, since a cat whose element moves in the page starts
  // its breath over.
  const everyone = [...seated, ...walks.filter((walk) => walk.way === 'home')].sort((a, b) => a.id.localeCompare(b.id));

  return (
    // 18px under the title from desktop up. On a phone it meets the top bar, its top line tucked under the bar's own.
    <div className="max-md:-mt-px md:mt-[18px]">
      {/* One band for both rooms, so it keeps measuring its width as the window grows past a phone's. */}
      <div ref={bandRef} className="bleed border-y border-rail-line">
        {bare ? (
          <Room scale={scale} gray={gray}>
            {/* The starter boxes take the bookshelf's place in a room too narrow for both. */}
            {BARE_CAFE.filter(({ art }) => boxes === 0 || art !== 'bookshelf' || available >= BARE_SHELF_ROOM).map(({ art, place }) => (
              <Prop key={art} art={art} {...place} />
            ))}
            <Boxes spots={BOX_SPOTS.bare.slice(0, boxes)} />
          </Room>
        ) : (
          <div ref={scrollerRef} className="no-scrollbar overflow-x-auto overflow-y-hidden">
            <Room scale={scale} gray={gray} width={width}>
              {/* The groups left to right, each where `fitCafe` puts it. */}
              {groups.map((group) => (
                <div key={group.id} className="absolute inset-y-0" style={{ left: group.x * scale, width: group.width * scale }}>
                  {group.props.map(({ art, place }) => (
                    <Prop key={art} art={art} {...place} />
                  ))}
                  {group.id === 'bed' && <Bed cuddle={cuddle} />}
                  {group.id === 'bed' && <Boxes spots={BOX_SPOTS.full.slice(0, boxes)} />}
                </div>
              ))}
              {/* The cats over all the furniture, placed across the whole room, so one walks from group to group. */}
              {everyone.map(cat)}
            </Room>
          </div>
        )}
      </div>
      {/* A room that pans starts at the bed, the middle of a phone's room, rather than at the window. */}
      {pans && <ScrollMarks scroller={scrollerRef} start={PAN_START * scale} />}
    </div>
  );
};
