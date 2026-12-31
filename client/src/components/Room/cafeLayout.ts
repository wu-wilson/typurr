import { BODY_REACH, STROLL } from '../common/catMoves';
import { poseSize } from '../common/CatSprite';

import type { Place } from './place';
import type { PropArt } from './Prop';
import type { CatMove } from '../common/catMoves';
import type { CatPose } from '../common/CatSprite';

export const CAFE = { height: 118, floor: 24, margin: 4, gap: 6 } as const;

const WIDE_ROOM = 700;

interface CafeGroup {
  id: 'window' | 'shelf' | 'bed' | 'tower' | 'wallshelf' | 'lounge' | 'counter' | 'plant2';
  width: number;
  extraOrder?: number;
  wideOnly?: boolean;
  props: { art: PropArt; place: Place }[];
}

const CAFE_GROUPS: CafeGroup[] = [
  {
    id: 'window',
    width: 86,
    props: [
      { art: 'window', place: { left: 4, top: 15 } },
      { art: 'hanging', place: { left: 50, top: 0 } },
      { art: 'framepaw', place: { left: 70, top: 32 } },
    ],
  },
  {
    id: 'shelf',
    width: 57,
    extraOrder: 1,
    props: [
      { art: 'bookshelf', place: { left: 0, bottom: 0 } },
      { art: 'monstera', place: { left: 33, bottom: 0 } },
    ],
  },
  { id: 'bed', width: 147, props: [{ art: 'rug', place: { left: 0, bottom: -15 } }] },
  {
    id: 'tower',
    width: 60,
    props: [
      { art: 'tower', place: { left: 0, bottom: -7 } },
      { art: 'bowls', place: { left: 35, bottom: -10 } },
    ],
  },
  {
    id: 'wallshelf',
    width: 58,
    extraOrder: 3,
    wideOnly: true,
    props: [
      { art: 'wallshelf', place: { left: 0, top: 24 } },
      { art: 'clock', place: { left: 44, top: 8 } },
    ],
  },
  {
    id: 'lounge',
    width: 100,
    extraOrder: 4,
    wideOnly: true,
    props: [
      { art: 'lamp', place: { left: 0, bottom: -6 } },
      { art: 'armchair', place: { left: 20, bottom: -8 } },
      { art: 'sidetable', place: { left: 74, bottom: -6 } },
    ],
  },
  { id: 'counter', width: 62, props: [{ art: 'counter', place: { left: 0, bottom: -7 } }] },
  { id: 'plant2', width: 24, extraOrder: 2, props: [{ art: 'monstera', place: { left: 0, bottom: 0 } }] },
];

export const BARE_CAFE: { art: PropArt; place: Place }[] = [
  { art: 'window', place: { left: 7, top: 17 } },
  { art: 'rug', place: { center: 0, bottom: -13 } },
  { art: 'bookshelf', place: { right: 17, bottom: 0 } },
];

export const LEAST_ROOM_FOR_SHELF_AND_BOXES = 218;

export const BOX_SPOTS: Record<'full' | 'bare', Place[]> = {
  full: [6, 50, 94].map((left) => ({ left, bottom: -12 })),
  bare: [-42, 0, 42].map((center) => ({ center, bottom: -8 })),
};

export const BED: Place = { left: 47, bottom: -11 };

export const CUDDLE: Place = { left: 55, bottom: -4 };

const BED_START = 94;

const TOWER_CAT_END = 288;

export function panStart(available: number): number {
  return Math.max(BED_START, TOWER_CAT_END - available);
}

export interface CatPlace extends Place {
  left: number;
}

export interface CafeSpot {
  group: CafeGroup['id'];
  pose: CatPose;
  place: CatPlace;
  doing: string;
  zzz?: boolean;
}

const CAFE_SPOTS: CafeSpot[] = [
  { group: 'tower', pose: 'sit', place: { left: 5, bottom: 41 }, doing: 'on top of the cat tower' },
  { group: 'window', pose: 'nap', place: { left: 0, top: 17 }, doing: 'asleep on the windowsill' },
  { group: 'bed', pose: 'nap', place: { left: 73, bottom: -4 }, doing: 'asleep in the bed', zzz: true },
  { group: 'bed', pose: 'sit', place: { left: 10, bottom: -10 }, doing: 'sitting on the rug' },
  { group: 'counter', pose: 'sit', place: { left: 12, bottom: 13 }, doing: 'sitting on the counter' },
  { group: 'counter', pose: 'sit', place: { left: 30, bottom: -19 }, doing: 'sitting by the counter' },
  { group: 'window', pose: 'sit', place: { left: 54, bottom: -10 }, doing: 'sitting by the window' },
  { group: 'window', pose: 'sit', place: { left: 4, bottom: -13 }, doing: 'sitting under the window' },
];

const PAIR_SPOTS: CafeSpot[] = [
  { group: 'bed', pose: 'nap', place: { left: 89, bottom: -4 }, doing: 'asleep in the bed', zzz: true },
  { group: 'bed', pose: 'nap', place: { left: 57, bottom: -4 }, doing: 'asleep in the bed', zzz: true },
];

export const PAIR = ['naru', 'sasu'];

const BED_SEAT = 2;

export function seatCafe(cats: string[]): { pair: boolean; seated: { id: string; spot: CafeSpot }[] } {
  const inBed = cats.filter((id) => PAIR.includes(id));
  const lastSpot = CAFE_SPOTS[CAFE_SPOTS.length - 1];
  const others = cats.filter((id) => !PAIR.includes(id));
  const spots = inBed.length > 0 ? CAFE_SPOTS.slice(0, -1).map((spot, seat) => (seat === BED_SEAT ? lastSpot : spot)) : CAFE_SPOTS;
  const seated = others.slice(0, spots.length).map((id, seat) => ({ id, spot: spots[seat] }));
  return { pair: inBed.length === PAIR.length, seated: [...seated, ...inBed.map((id) => ({ id, spot: PAIR_SPOTS[PAIR.indexOf(id)] }))] };
}

export function seatsWithout(seats: string[], id: string): string[] {
  const last = PAIR.includes(id) ? id : (seats.filter((seat) => !PAIR.includes(seat)).at(-1) ?? id);
  return seats.filter((seat) => seat !== last).map((seat) => (seat === id ? last : seat));
}

export function seatsSwapped(seats: string[], goingHome: string, comingOut: string): string[] {
  if (PAIR.includes(goingHome) || PAIR.includes(comingOut)) return [...seatsWithout(seats, goingHome), comingOut];
  return seats.map((id) => (id === goingHome ? comingOut : id));
}

export interface PlacedGroup extends CafeGroup {
  x: number;
}

export function fitCafe(available: number): { groups: PlacedGroup[]; width: number } {
  const need = (groups: CafeGroup[]): number =>
    groups.reduce((sum, group) => sum + group.width, 0) + CAFE.gap * (groups.length - 1) + CAFE.margin * 2;
  let shown = CAFE_GROUPS.filter((group) => group.extraOrder === undefined);
  const extras = CAFE_GROUPS.filter((group) => group.extraOrder !== undefined && (!group.wideOnly || available >= WIDE_ROOM)).sort(
    (a, b) => (a.extraOrder ?? 0) - (b.extraOrder ?? 0),
  );
  for (const extra of extras) {
    const tried = CAFE_GROUPS.filter((group) => shown.includes(group) || group === extra);
    if (need(tried) <= available) shown = tried;
  }
  const width = need(shown);
  const spare = Math.max(0, Math.floor(available - width));
  const gaps = shown.length - 1;
  let x = CAFE.margin;
  const groups = shown.map((group, index) => {
    const placed = { ...group, x };
    x += group.width + CAFE.gap + Math.floor(((index + 1) * spare) / gaps) - Math.floor((index * spare) / gaps);
    return placed;
  });
  return { groups, width };
}

const isOffFloor = ({ top, bottom }: Place): boolean => top !== undefined || (bottom ?? 0) > 0;

const IN_FRONT_OF_FURNITURE = -10;

export function walkPlace({ pose, place }: CafeSpot): CatPlace {
  const centered = (poseSize(pose).width - poseSize('walk').width) / 2;
  return { left: place.left + centered, bottom: isOffFloor(place) ? IN_FRONT_OF_FURNITURE : place.bottom };
}

export function stirsAt(spot: CafeSpot, seated: { spot: CafeSpot }[], group: PlacedGroup, roomWidth: number): CatMove[] {
  if (spot.pose !== 'sit' || isOffFloor(spot.place)) return [];
  const span = ({ pose, place }: CafeSpot): { left: number; right: number } => ({ left: place.left, right: place.left + poseSize(pose).width });
  const { left, right } = span(spot);
  const strollsLeft = left + right > group.width;
  const strolled = {
    left: left - BODY_REACH - (strollsLeft ? STROLL.most : 0),
    right: right + BODY_REACH + (strollsLeft ? 0 : STROLL.most),
  };
  const blocked = seated.some(({ spot: other }) => {
    const beside = other !== spot && other.group === spot.group && !isOffFloor(other.place);
    return beside && span(other).left < strolled.right && span(other).right > strolled.left;
  });
  const moves: CatMove[] = [];
  if (group.x + right + BODY_REACH <= roomWidth) moves.push('stretch');
  if (!blocked) moves.push(strollsLeft ? 'strollLeft' : 'strollRight');
  return moves;
}
