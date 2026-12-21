import React, { useContext, useLayoutEffect, useRef } from 'react';

import { BARE_CAFE, BARE_SHELF_ROOM, BED, BOX_SPOTS, CUDDLE, fitCafe, PAIR, PAN_START, seatCafe, stirsAt, walkPlace } from './cafeLayout';
import { placeStyle, RoomContext } from './place';
import { Prop } from './Prop';
import { Room } from './Room';
import { RoomCat, Zzz } from './RoomCat';
import { RoomLink } from './RoomLink';
import { ScrollMarks } from './ScrollMarks';
import { useCafeWalks } from './useCafeWalks';
import { MysteryBox } from '../common/MysteryBox';

import { useBreakpoint } from '../../hooks/useBreakpoint';
import { useCafeNav } from '../../hooks/useCafeNav';
import { useElementWidth } from '../../hooks/useElementWidth';
import { useReducedMotion } from '../../hooks/useMotion';
import { useRoomScale } from '../../hooks/useRoomScale';
import { useStirs } from '../../hooks/useStirs';
import { usePlayer } from '../../store/player';

import { art } from '../../lib/art';

import { CAST_BY_ID } from '../../constants/cats';

import type { CafeSpot, PlacedGroup } from './cafeLayout';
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
    <MysteryBox key={index} scale={scale} label="A locked cat, peeking out of a box" style={placeStyle(spot, scale, 40)} />
  ));
};

interface CafeRoomProps {
  /** Cat ids out in the cafe, in seat order, eight at most. */
  cats: string[];
  /** Each cat links to its page, named in a tag on hover, focus or a first tap. */
  linked?: boolean;
  /** How many starter boxes stand in it before the first cat, from the first of their spots. */
  boxes?: number;
}

/**
 * The cafe's room band across the whole window: flat furniture, and the cats who are out settled into their spots.
 * @param props - The cats out, whether cats link to their pages, and how many starter boxes stand in it
 * @returns The band, showing more of the room on a wider screen, and panning sideways with pan marks under it where the
 *   room is wider than the screen
 */
export const CafeRoom: React.FC<CafeRoomProps> = ({ cats, linked = false, boxes = 0 }) => {
  const bandRef = useRef<HTMLDivElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const scale = useRoomScale();
  const phone = useBreakpoint() === 'phone';
  const gray = usePlayer((state) => state.worn === null);
  const still = useReducedMotion();
  const available = useElementWidth(bandRef) / scale;
  const { groups, width } = fitCafe(available);
  const { pair, seated } = seatCafe(cats);
  const { open } = useCafeNav();
  // With nobody to seat or link, the room is one screen wide wherever the whole room won't fit, so it never pans. Before
  // the first measure the room is taken to fit, so a wide screen never draws the narrow room first.
  const bare = !linked && cats.length === 0 && (phone || (available > 0 && width > available));
  const pans = !bare && available > 0 && width > available;
  const nameOf = (id: string): string => CAST_BY_ID.get(id)?.name ?? id;
  // A cat's page opens the way its tile opens it, so the cafe keeps its place, and closing it or going back puts focus
  // back on the cat here.
  const linkTo = (id: string, tag: string): RoomLinkTarget => ({ to: `/cafe/${id}`, tag, onOpen: () => open(id, { byRoom: true }) });
  const linkOf = (id: string): RoomLinkTarget | undefined => (linked ? linkTo(id, nameOf(id)) : undefined);
  // A spot's place in the room, and the floor a cat walks along to it, in art pixels from the room's left edge.
  const groupOf = (spot: CafeSpot): PlacedGroup => groups.find((group) => group.id === spot.group) ?? groups[0];
  const inRoom = (spot: CafeSpot, place: Place): Place => ({ ...place, left: groupOf(spot).x + (place.left ?? 0) });
  const floorOf = (spot: CafeSpot): Place => inRoom(spot, walkPlace(spot));
  const between = (from: CafeSpot, to: CafeSpot): Offset => {
    const [start, end] = [floorOf(from), floorOf(to)];
    return { x: (start.left ?? 0) - (end.left ?? 0), y: (start.bottom ?? 0) - (end.bottom ?? 0) };
  };
  const { walks, end } = useCafeWalks(cats, seated, still, between);
  // The pair curl up together once neither is on its way, and until then each naps in his half of the bed. They're out
  // only in the cafe's own room, which links its cats.
  const cuddle = pair && !walks.some((walk) => PAIR.includes(walk.id)) ? linkTo('naru', 'Naru and Sasu') : null;
  const candidates: StirCandidate[] = seated.flatMap(({ id, spot }) => {
    const moves = walks.some((walk) => walk.id === id) ? [] : stirsAt(spot, groupOf(spot), Math.max(available, width));
    return moves.length > 0 ? [{ id, moves }] : [];
  });
  // Now and then one of them gets up for a moment, though never while a cat walks or poofs.
  const { stir, settle } = useStirs(candidates, still || walks.length > 0, STIR_EVERY);

  // A room that pans starts at the bed, the middle of a phone's room, rather than at the window.
  useLayoutEffect(() => {
    const scroller = scrollerRef.current;
    if (pans && scroller) scroller.scrollLeft = PAN_START * scale;
  }, [pans, scale]);

  const cat = ({ id, spot }: { id: string; spot: CafeSpot }): React.ReactNode => {
    const walk = walks.find((each) => each.id === id);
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
          label={`${nameOf(id)} ${from ? 'changing spots' : 'walking in'}`}
          link={linkOf(id)}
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
        label={`${nameOf(id)} ${spot.doing}`}
        link={linkOf(id)}
        {...inRoom(spot, spot.place)}
      />
    );
  };
  // A cat sent home poofs out where it was drawn, in its spot or on its way there.
  const poofs = walks.flatMap((walk) =>
    walk.way === 'home'
      ? [
          <RoomCat
            key={walk.id}
            id={walk.id}
            pose={walk.walking ? 'walk' : walk.spot.pose}
            move="poof"
            onMoved={() => end(walk.id, 'home')}
            label={`${nameOf(walk.id)} going home`}
            {...(walk.walking ? floorOf(walk.spot) : inRoom(walk.spot, walk.spot.place))}
          />,
        ]
      : [],
  );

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
              {[...seated.map(cat), ...poofs]}
            </Room>
          </div>
        )}
      </div>
      {!bare && <ScrollMarks scroller={scrollerRef} />}
    </div>
  );
};
