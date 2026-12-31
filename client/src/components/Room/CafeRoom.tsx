import React, { useContext, useRef } from 'react';

import { BARE_CAFE, BED, BOX_SPOTS, CUDDLE, fitCafe, LEAST_ROOM_FOR_SHELF_AND_BOXES, PAIR, panStart, seatCafe, stirsAt, walkPlace } from './cafeLayout';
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

const CUDDLE_SHEET = { src: art('cafe/naru-sasu-cuddle.png'), width: 84, height: 32 } as const;

const STIR_EVERY_MS = { least: 20_000, most: 45_000 };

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
          <Zzz scale={scale} />
        </RoomLink>
      )}
    </>
  );
};

const Boxes: React.FC<{ spots: Place[] }> = ({ spots }) => {
  const scale = useContext(RoomContext);
  return spots.map((spot, index) => (
    <MysteryBox key={index} scale={scale} style={placeStyle(spot, scale, MYSTERY_BOX_SIZE.width)} />
  ));
};

interface CafeRoomProps {
  notices: React.ReactNode;
  cats?: string[];
  boxes?: number;
}

export const CafeRoom: React.FC<CafeRoomProps> = ({ notices, cats, boxes = 0 }) => {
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
  const measured = available > 0;
  const overflows = measured && width > available;
  const bare = cats === undefined && (phone || overflows);
  const pans = !bare && overflows;
  const linkTo = (id: string, tag = catName(id)): RoomLinkTarget => ({ to: `/cafe/${id}`, tag, onOpen: () => open(id, { byRoom: true }) });
  const groupOf = (spot: CafeSpot): PlacedGroup => groups.find((group) => group.id === spot.group) ?? groups[0];
  const inRoom = (spot: CafeSpot, place: CatPlace): CatPlace => ({ ...place, left: groupOf(spot).x + place.left });
  const floorOf = (spot: CafeSpot): CatPlace => inRoom(spot, walkPlace(spot));
  const between = (from: CafeSpot, to: CafeSpot): Offset => {
    const [start, end] = [floorOf(from), floorOf(to)];
    return { x: start.left - end.left, y: (start.bottom ?? 0) - (end.bottom ?? 0) };
  };
  const { walks, end } = useCafeWalks(out, seated, still, between);
  const { status: cuddleArt } = useImageStatus(out.some((id) => PAIR.includes(id)) ? CUDDLE_SHEET.src : '');
  const cuddle = pair && cuddleArt !== 'failed' && !walks.some((walk) => PAIR.includes(walk.id)) ? linkTo('naru', 'Naru and Sasu') : null;
  const candidates: StirCandidate[] = seated.flatMap(({ id, spot }) => {
    const moves = walks.some((walk) => walk.id === id) ? [] : stirsAt(spot, seated, groupOf(spot), Math.max(available, width));
    return moves.length > 0 ? [{ id, moves }] : [];
  });
  const { stir, settle } = useStirs(candidates, still || walks.length > 0, STIR_EVERY_MS);

  const cat = ({ id, spot }: { id: string; spot: CafeSpot }): React.ReactNode => {
    const walk = walks.find((each) => each.id === id);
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
  const everyoneById = [...seated, ...walks.filter((walk) => walk.way === 'home')].sort((a, b) => a.id.localeCompare(b.id));

  return (
    <>
      {!phone && notices}
      <div className="max-md:-mt-px md:mt-[18px]">
        <div ref={bandRef} className="bleed border-y border-rail-line">
          {bare ? (
            <Room scale={scale} gray={gray}>
              {BARE_CAFE.filter(({ art }) => boxes === 0 || art !== 'bookshelf' || available >= LEAST_ROOM_FOR_SHELF_AND_BOXES).map(({ art, place }) => (
                <Prop key={art} art={art} {...place} />
              ))}
              <Boxes spots={BOX_SPOTS.bare.slice(0, boxes)} />
            </Room>
          ) : (
            <div ref={scrollerRef} className="no-scrollbar overflow-x-auto overflow-y-hidden">
              <Room scale={scale} gray={gray} width={width}>
                {groups.map((group) => (
                  <div key={group.id} className="absolute inset-y-0" style={{ left: group.x * scale, width: group.width * scale }}>
                    {group.props.map(({ art, place }) => (
                      <Prop key={art} art={art} {...place} />
                    ))}
                    {group.id === 'bed' && <Bed cuddle={cuddle} />}
                    {group.id === 'bed' && <Boxes spots={BOX_SPOTS.full.slice(0, boxes)} />}
                  </div>
                ))}
                {everyoneById.map(cat)}
              </Room>
            </div>
          )}
        </div>
        {pans && <ScrollMarks scroller={scrollerRef} start={panStart(available) * scale} />}
      </div>
      {phone && notices}
    </>
  );
};
