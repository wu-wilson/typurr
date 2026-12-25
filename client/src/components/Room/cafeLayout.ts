import { BODY_REACH, STROLL } from '../common/catMoves';
import { poseSize } from '../common/CatSprite';

import type { Place } from './place';
import type { PropArt } from './Prop';
import type { CatMove } from '../common/catMoves';
import type { CatPose } from '../common/CatSprite';

/** The cafe's size in art pixels: its height, its floor, the margin at each end and the least gap between groups. */
export const CAFE = { height: 118, floor: 24, margin: 4, gap: 6 } as const;

/** The least width in art pixels of a room that gains the wide room's own corners, the wall shelf and the lounge. */
const WIDE_ROOM = 700;

/** A stretch of the cafe, laid out left to right with the spare width shared between them. */
interface CafeGroup {
  id: 'window' | 'shelf' | 'bed' | 'tower' | 'wallshelf' | 'lounge' | 'counter' | 'plant2';
  width: number;
  /** Shows only with width to spare, lower first, so a wide screen shows more of the room and a phone pans less. */
  extra?: number;
  /** Shows only in a room {@link WIDE_ROOM} art pixels wide or wider, so a wide room gains a corner, never a repeat. */
  wide?: boolean;
  props: { art: PropArt; place: Place }[];
}

/** The cafe's groups, left to right. */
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
    extra: 1,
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
    extra: 3,
    wide: true,
    props: [
      { art: 'wallshelf', place: { left: 0, top: 24 } },
      { art: 'clock', place: { left: 44, top: 8 } },
    ],
  },
  {
    id: 'lounge',
    width: 100,
    extra: 4,
    wide: true,
    props: [
      { art: 'lamp', place: { left: 0, bottom: -6 } },
      { art: 'armchair', place: { left: 20, bottom: -8 } },
      { art: 'sidetable', place: { left: 74, bottom: -6 } },
    ],
  },
  { id: 'counter', width: 62, props: [{ art: 'counter', place: { left: 0, bottom: -7 } }] },
  { id: 'plant2', width: 24, extra: 2, props: [{ art: 'monstera', place: { left: 0, bottom: 0 } }] },
];

/** The room with nobody to seat, one screen wide where the whole room won't fit: the window, the rug and a bookshelf. */
export const BARE_CAFE: { art: PropArt; place: Place }[] = [
  { art: 'window', place: { left: 7, top: 17 } },
  { art: 'rug', place: { center: 0, bottom: -13 } },
  { art: 'bookshelf', place: { right: 17, bottom: 0 } },
];

/** The least width in art pixels of a bare room whose bookshelf stands 2 clear of the starter boxes on its rug. */
export const BARE_SHELF_ROOM = 218;

/** Where the three starter boxes stand, in art pixels: in the whole room's bed group, or on a bare room's rug. */
export const BOX_SPOTS: Record<'full' | 'bare', Place[]> = {
  // In front of the rug and the bed.
  full: [6, 50, 94].map((left) => ({ left, bottom: -12 })),
  // Side by side, 2 apart.
  bare: [-42, 0, 42].map((center) => ({ center, bottom: -8 })),
};

/** The bed for two, in the bed group. */
export const BED: Place = { left: 47, bottom: -11 };

/** Where Naru and Sasu curl up together in the bed for two while both are out, as low in it as a lone nap. */
export const CUDDLE: Place = { left: 55, bottom: -4 };

/** Where a room too wide for its screen starts panned to, in art pixels: just left of the bed group. */
export const PAN_START = 94;

/** A cat's place, always from its group's left edge, or from the room's once `CafeRoom` puts it there. */
export interface CatPlace extends Place {
  left: number;
}

/** A real cat spot, where a cat out in the cafe settles. */
export interface CafeSpot {
  group: CafeGroup['id'];
  pose: CatPose;
  place: CatPlace;
  /** What a cat here is doing, said after its name. */
  doing: string;
  /** Zs float over a cat napping here, where the wall above has room for them. */
  zzz?: boolean;
}

/** The spots in seat order, none overlapping another or a half of the bed in use, so each cat is its own to tap. */
const CAFE_SPOTS: CafeSpot[] = [
  { group: 'tower', pose: 'sit', place: { left: 5, bottom: 41 }, doing: 'on top of the cat tower' },
  { group: 'window', pose: 'nap', place: { left: 0, top: 17 }, doing: 'asleep on the windowsill' },
  { group: 'bed', pose: 'nap', place: { left: 73, bottom: -4 }, doing: 'asleep in the bed', zzz: true },
  { group: 'bed', pose: 'sit', place: { left: 10, bottom: -10 }, doing: 'sitting on the rug' },
  { group: 'counter', pose: 'sit', place: { left: 12, bottom: 13 }, doing: 'sitting on the counter' },
  // Forward of the cat on the counter.
  { group: 'counter', pose: 'sit', place: { left: 30, bottom: -19 }, doing: 'sitting by the counter' },
  { group: 'window', pose: 'sit', place: { left: 54, bottom: -10 }, doing: 'sitting by the window' },
  { group: 'window', pose: 'sit', place: { left: 4, bottom: -13 }, doing: 'sitting under the window' },
];

/** Naru's and Sasu's halves of the bed for two, as the cuddle has them, where each naps whenever he's out. */
const PAIR_SPOTS: CafeSpot[] = [
  { group: 'bed', pose: 'nap', place: { left: 89, bottom: -4 }, doing: 'asleep in the bed', zzz: true },
  { group: 'bed', pose: 'nap', place: { left: 57, bottom: -4 }, doing: 'asleep in the bed', zzz: true },
];

/** The bonded pair, in the order of their halves of the bed. */
export const PAIR = ['naru', 'sasu'];

/** The seat whose spot is the bed, which takes the last spot instead while Naru or Sasu has the bed. */
const BED_SEAT = 2;

/**
 * Where each cat out sits, from its seat, with Naru and Sasu in their own halves of the bed whenever they're out.
 * @param cats - Cat ids in seat order
 * @returns Whether both of the pair are out to share the bed, and each cat's spot
 */
export function seatCafe(cats: string[]): { pair: boolean; seated: { id: string; spot: CafeSpot }[] } {
  const inBed = cats.filter((id) => PAIR.includes(id));
  // While the bed is taken, the cat in its seat sits under the window, the last spot, which no other seat reaches then.
  const spare = CAFE_SPOTS[CAFE_SPOTS.length - 1];
  // Nine can be out until the account is read again, as when a box's new cat takes a seat another device just freed. The
  // ninth has no spot, so it waits.
  const others = cats.filter((id) => !PAIR.includes(id)).slice(0, CAFE_SPOTS.length);
  const seated = others.map((id, index) => ({ id, spot: inBed.length > 0 && index === BED_SEAT ? spare : CAFE_SPOTS[index] }));
  return { pair: inBed.length === PAIR.length, seated: [...seated, ...inBed.map((id) => ({ id, spot: PAIR_SPOTS[PAIR.indexOf(id)] }))] };
}

/**
 * The seats once a cat goes home, the last cat with a spot of its own taking its seat, so nobody else moves.
 * @param seats - Cat ids in seat order
 * @param id - The cat going home. Naru or Sasu, who nap in the bed whatever their seats, simply leaves
 * @returns The seats left, in order
 */
export function seatsWithout(seats: string[], id: string): string[] {
  const last = PAIR.includes(id) ? id : (seats.filter((seat) => !PAIR.includes(seat)).at(-1) ?? id);
  return seats.filter((seat) => seat !== last).map((seat) => (seat === id ? last : seat));
}

/**
 * The seats once one cat goes home and another comes out in its place, as choosing who's out in a full cafe does.
 * @param seats - Cat ids in seat order
 * @param out - The cat going home
 * @param into - The cat coming out, which takes the seat it leaves unless either is one of the pair, whose seats are
 *   the bed
 * @returns The seats, in order
 */
export function seatsSwapped(seats: string[], out: string, into: string): string[] {
  if (PAIR.includes(out) || PAIR.includes(into)) return [...seatsWithout(seats, out), into];
  return seats.map((id) => (id === out ? into : id));
}

/** A group with where it stands, in art pixels from the room's left edge. */
export interface PlacedGroup extends CafeGroup {
  x: number;
}

/**
 * The groups that fit a room this wide, with the spare width shared between them in whole art pixels.
 * @param available - The room's width in art pixels, which takes every group without `extra`, then each extra one in its
 *   order while it fits, the wide room's corners only from {@link WIDE_ROOM}
 * @returns The groups to draw, left to right, each with its place, and the width they need
 */
export function fitCafe(available: number): { groups: PlacedGroup[]; width: number } {
  const need = (groups: CafeGroup[]): number =>
    groups.reduce((sum, group) => sum + group.width, 0) + CAFE.gap * (groups.length - 1) + CAFE.margin * 2;
  let shown = CAFE_GROUPS.filter((group) => group.extra === undefined);
  const extras = CAFE_GROUPS.filter((group) => group.extra !== undefined && (!group.wide || available >= WIDE_ROOM)).sort(
    (a, b) => (a.extra ?? 0) - (b.extra ?? 0),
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

/**
 * Whether a place is up on the furniture rather than on the floor.
 * @param place - The place, in art pixels
 * @returns True on the wall or above the floor line
 */
const isUp = ({ top, bottom }: Place): boolean => top !== undefined || (bottom ?? 0) > 0;

/**
 * Where a cat walks in to its spot or away from it, always on the floor, so it never walks on air.
 * @param spot - The spot
 * @returns The walk's place in art pixels: the spot itself on the floor, or the floor in front of one on the furniture,
 *   centered under a nap's wider box
 */
export function walkPlace({ pose, place }: CafeSpot): CatPlace {
  return { left: place.left + (pose === 'nap' ? 8 : 0), bottom: isUp(place) ? -10 : place.bottom };
}

/**
 * What a cat in a spot may do when it gets up for a moment.
 * @param spot - The spot
 * @param seated - Every cat's spot
 * @param group - Its group, placed in the room
 * @param room - The room's width in art pixels
 * @returns For a cat sitting on the floor, a stretch if it stays in the room, and a stroll toward the middle of its group
 *   and back unless that runs into a cat beside it, like Sasu in his half of the bed. None for a napping cat, or one up on
 *   the furniture, whose stretch would reach past the tower's or counter's top
 */
export function stirsAt(spot: CafeSpot, seated: { spot: CafeSpot }[], group: PlacedGroup, room: number): CatMove[] {
  if (spot.pose !== 'sit' || isUp(spot.place)) return [];
  const span = ({ pose, place }: CafeSpot): { left: number; right: number } => ({ left: place.left, right: place.left + poseSize(pose).width });
  const { left, right } = span(spot);
  const leftward = left + right > group.width;
  // Its body trails behind it there and back, so it takes room on both sides.
  const from = left - BODY_REACH - (leftward ? STROLL.most : 0);
  const to = right + BODY_REACH + (leftward ? 0 : STROLL.most);
  const blocked = seated.some(({ spot: other }) => {
    const beside = other !== spot && other.group === spot.group && !isUp(other.place);
    return beside && span(other).left < to && span(other).right > from;
  });
  const moves: CatMove[] = [];
  if (group.x + right + BODY_REACH <= room) moves.push('stretch');
  if (!blocked) moves.push(leftward ? 'strollLeft' : 'strollRight');
  return moves;
}
