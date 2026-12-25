import { useEffect, useState } from 'react';

import { loadImage } from '../../hooks/useImageStatus';

import { art } from '../../lib/art';

import { GIFT_BEATS } from '../../constants/animations';
import { API_TIMEOUT_MS } from '../../constants/config';

/** A sheet's cell in art pixels, with its pivot at the bottom center, under the middle of the head. */
export const CELL = {
  width: 64,
  height: 40,
  /** Where a sitting or napping sprite sits in the cell, so a cell drawn there lands on the box the still pose had. */
  left: 16,
  top: 8,
} as const;

/** What a cat does beyond breathing, blinking and napping. */
export type CatMove = 'walkIn' | 'poof' | 'strollLeft' | 'strollRight' | 'doze' | 'hop' | 'cheer' | 'giftCheer' | 'stretch' | 'slowBlink' | 'tailFlick';

/** Where a cat stands from its place, in art pixels: right, and up toward the wall. */
export interface Offset {
  x: number;
  y: number;
}

/** The rows the moves play, which a cat's sheet and the effects' must have. */
const CAT_ROWS = ['tail-flick', 'stand', 'turn-left', 'turn-right', 'walk-left', 'walk-right', 'hop', 'stretch', 'doze'];
const FX_ROWS = ['sparkle', 'heart', 'poof'];

/** How far right of its place a cat that's just come on screen sets off walking in, in art pixels. */
const WALK_IN = 24;

/** How far a stroll goes before it turns back, in art pixels. */
export const STROLL = { least: 8, most: 16 };

/** How far past a sitting cat's box its body reaches on either side, turned to walk or stretched out, in art pixels. */
export const BODY_REACH = 14;

/** The poof's frame whose cloud covers the cat, from which the cat is gone. */
const POOF_COVER = 2;

/** How long the loop sheets' first idle frame holds (ms), as `cat-idle` in index.css holds it. */
const BREATH_MS = 1100;

/** The slow blink holds the blink's three frames (ms). */
const SLOW_BLINK = [300, 900, 300];

/** An image of cells, and its size in art pixels. */
interface Art {
  src: string;
  width: number;
  height: number;
}

/** A cat's sheet: its image and each row by name, like walk-left, with its frames' durations (ms). */
interface CatSheet extends Art {
  rows: Record<string, { row: number; ms: number[] }>;
}

/** One frame of a move: its art and where in it the cell sits, where the cat is, and how long it holds. */
export interface MoveFrame {
  /** The art, or empty once the cat is gone, as behind a poof. */
  src: string;
  /** The art's size and its position behind the cell, in art pixels. */
  size: [number, number];
  at: [number, number];
  /** Where the cat is from its place. */
  x: number;
  y: number;
  ms: number;
}

/** An effect over the cat from fx.png: its image, its row and frames (ms), starting `from` ms into the move. */
interface MoveFx extends Art {
  from: number;
  row: number;
  ms: number[];
  /** Its color: the look's accent for sparkles and the heart, and quiet gray (`--ink-3`) for the poof's smoke. */
  tone: 'acc' | 'gray';
}

/** A move ready to play. */
export interface MovePlan {
  frames: MoveFrame[];
  fx: MoveFx | null;
}

/** Sheets read so far: a sheet, or null when it couldn't be read. */
const SHEETS = new Map<string, CatSheet | null>();
/** Each sheet's load, in or on its way. One that failed goes, so the next cat drawn asks again. */
const LOADS = new Map<string, Promise<void>>();

/**
 * A field of parsed JSON.
 * @param data - The parsed JSON
 * @param key - The field's name
 * @returns Its value, or undefined without one
 */
const field = (data: unknown, key: string): unknown => (typeof data === 'object' && data !== null ? Reflect.get(data, key) : undefined);

/**
 * Reads a sheet's JSON, Aseprite's format, into its rows.
 * @param name - The sheet, like miso or fx
 * @param data - The parsed JSON
 * @param rows - The rows it must have
 * @returns The sheet, or null when it isn't one or lacks a row
 */
function readSheet(name: string, data: unknown, rows: string[]): CatSheet | null {
  const frames = field(data, 'frames');
  const tags = field(field(data, 'meta'), 'frameTags');
  const size = field(field(data, 'meta'), 'size');
  if (!Array.isArray(frames) || !Array.isArray(tags)) return null;
  const durations = frames.map((frame: unknown) => Number(field(frame, 'duration')));
  const sheet: CatSheet = { src: art(`cats/sheets/${name}.png`), width: Number(field(size, 'w')), height: Number(field(size, 'h')), rows: {} };
  tags.forEach((tag: unknown) => {
    const from = Number(field(tag, 'from'));
    sheet.rows[String(field(tag, 'name'))] = { row: Number(field(tag, 'row')), ms: durations.slice(from, Number(field(tag, 'to')) + 1) };
  });
  const whole = (row: string): boolean => Number.isInteger(sheet.rows[row]?.row) && sheet.rows[row].ms.length > 0 && sheet.rows[row].ms.every((ms) => ms > 0);
  return sheet.width > 0 && sheet.height > 0 && rows.every(whole) ? sheet : null;
}

/**
 * Loads a picture the way a CSS mask asks for it, in CORS mode.
 * @param src - The picture's URL
 * @param signal - Gives up on it, as the sheet's timer does
 * @returns Resolves once it's in, and rejects when it fails or is given up on
 */
function loadMask(src: string, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => resolve();
    image.onerror = () => reject(new Error(`Couldn't load ${src}`));
    signal.addEventListener('abort', () => reject(new Error(`Gave up on ${src}`)));
    image.src = src;
  });
}

/**
 * Reads a sheet and loads its image, once unless that fails or outlasts `API_TIMEOUT_MS`, which keeps null.
 * @param name - The sheet, like miso or fx
 * @returns Resolves once its JSON is in, and for the effects their picture too, or once it has failed, rather than
 *   waiting on a stalled connection
 */
function loadSheet(name: string): Promise<void> {
  let load = LOADS.get(name);
  if (!load) {
    // A controller and timer rather than `AbortSignal.timeout`, which older Safari lacks.
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), API_TIMEOUT_MS);
    // Low, since a fetch otherwise goes ahead of the pictures on screen.
    load = fetch(art(`cats/sheets/${name}.json`), { signal: controller.signal, priority: 'low' })
      .then((response) => (response.ok ? response.json() : null))
      .then(async (data: unknown) => {
        const sheet = readSheet(name, data, name === 'fx' ? FX_ROWS : CAT_ROWS);
        // The effects draw through a CSS mask, which asks for its picture in CORS mode, and WebKit keeps a picture loaded
        // in one mode from serving the other, so it would load it again for every effect. Their picture loads as the
        // mask's does, and they're in once it is.
        if (sheet && name === 'fx') await loadMask(sheet.src, controller.signal);
        // A cat's image loads too, so the first move draws its own first frame rather than the pose it ends in. A failure
        // here is left to the move's own load, which finds it and leaves the cat in its pose.
        else if (sheet) loadImage(sheet.src).catch(() => undefined);
        SHEETS.set(name, sheet);
      })
      // A sheet that can't be read leaves the cat in its pose, or its moves with no effects, which is all a failed load
      // costs.
      .catch(() => SHEETS.set(name, null))
      .then(() => {
        window.clearTimeout(timer);
        if (!SHEETS.get(name)) LOADS.delete(name);
      });
    LOADS.set(name, load);
  }
  return load;
}

/**
 * A sheet, once its JSON is in, and for the effects their picture too.
 * @param name - The sheet, like miso or fx
 * @returns The sheet, null for one that failed to load, or undefined while it loads
 */
export function useCatSheet(name: string): CatSheet | null | undefined {
  const [, setLoaded] = useState(0);
  const sheet = SHEETS.get(name);

  // Waits whenever this render had no sheet yet, even one that has come in since, so the cat draws again with it.
  useEffect(() => {
    if (sheet !== undefined) return;
    let cancelled = false;
    loadSheet(name).then(() => {
      if (!cancelled) setLoaded((count) => count + 1);
    });
    return () => {
      cancelled = true;
    };
  }, [name, sheet]);

  return sheet;
}

/**
 * Starts loading a cat's loop sheet, its sheet and the effects ahead of its first move, so it plays at once.
 * @param id - The cat's id in the cast
 */
export function warmSheet(id: string): void {
  // A load that fails is left to the move's own.
  loadImage(loopsOf(id).src).catch(() => undefined);
  void loadSheet(id);
  void loadSheet('fx');
}

/**
 * Where a move sets off, so a cat waits there while its art is on its way.
 * @param move - The move
 * @param here - Where the cat stands from its place, or null for a cat that's just come on screen
 * @returns Where it stands, or for a cat that's just come on screen, `WALK_IN` to the right for a walk in and its place
 *   for the rest
 */
export function moveStart(move: CatMove, here: Offset | null): Offset {
  return here ?? { x: move === 'walkIn' ? WALK_IN : 0, y: 0 };
}

/**
 * A cell of a sheet as a frame.
 * @param art - The sheet
 * @param column - The cell's column
 * @param row - The cell's row
 * @param at - Where the cat is from its place, in art pixels
 * @param ms - How long it holds
 * @returns The frame
 */
const cell = (art: Art, column: number, row: number, { x, y }: Offset, ms: number): MoveFrame => ({
  src: art.src,
  size: [art.width, art.height],
  at: [-column * CELL.width, -row * CELL.height],
  x,
  y,
  ms,
});

/** The cat's place. */
const PLACE: Offset = { x: 0, y: 0 };

/**
 * A row of a sheet with its own timing, every frame in one place.
 * @param sheet - The cat's sheet
 * @param name - The row, like stand
 * @param at - Where the cat is from its place, in art pixels, or its place
 * @returns The row's frames
 */
const play = (sheet: CatSheet, name: string, at = PLACE): MoveFrame[] => sheet.rows[name].ms.map((ms, column) => cell(sheet, column, sheet.rows[name].row, at, ms));

/**
 * A cat's loop sheet: the idle on row 0, the blink on row 1 and the nap on row 2.
 * @param id - The cat's id in the cast
 * @returns Its image, and its size in art pixels
 */
export const loopsOf = (id: string): Art => ({ src: art(`cats/loops/${id}.png`), width: 192, height: 120 });

/**
 * One breath before a reaction, so it plays once the result has been seen.
 * @param id - The cat's id in the cast
 * @param ms - How long it holds: its own time, or less before a gift's cheer, which waits only for the gift's tile
 * @returns The idle's first frame, held that long
 */
const beat = (id: string, ms = BREATH_MS): MoveFrame => cell(loopsOf(id), 0, 0, PLACE, ms);

/**
 * Whether a walk from one place to another heads left, as one that goes nowhere sideways does too.
 * @param from - Where it sets off
 * @param to - Where it stops
 * @returns True heading left
 */
const leftward = (from: Offset, to: Offset): boolean => to.x <= from.x;

/**
 * A walk a pixel a frame on the sheet's walk row, sideways and toward or away from the wall at once.
 * @param sheet - The cat's sheet
 * @param from - Where it sets off
 * @param to - Where it stops
 * @returns A frame on each pixel it steps onto, the last at `to`, or none when it's already there
 */
function walk(sheet: CatSheet, from: Offset, to: Offset): MoveFrame[] {
  const steps = Math.max(Math.abs(to.x - from.x), Math.abs(to.y - from.y));
  const { row, ms } = sheet.rows[leftward(from, to) ? 'walk-left' : 'walk-right'];
  // The steps toward the wall spread evenly along the way.
  return Array.from({ length: steps }, (_, step) => {
    const along = (step + 1) / steps;
    const at = { x: from.x + Math.round((to.x - from.x) * along), y: from.y + Math.round((to.y - from.y) * along) };
    return cell(sheet, step % ms.length, row, at, ms[step % ms.length]);
  });
}

/**
 * A walk with the sheet's stand and turn either side, so the body never swaps in one jump.
 * @param sheet - The cat's sheet
 * @param from - Where it sets off
 * @param to - Where it stops
 * @returns The frames
 */
function leg(sheet: CatSheet, from: Offset, to: Offset): MoveFrame[] {
  const turn = leftward(from, to) ? 'turn-left' : 'turn-right';
  return [...play(sheet, 'stand', from), ...play(sheet, turn, from), ...walk(sheet, from, to), ...play(sheet, turn, to), ...play(sheet, 'stand', to)];
}

/**
 * How long frames play end to end.
 * @param frames - The frames, each with its time (ms)
 * @returns Their time (ms)
 */
export const timeOf = (frames: { ms: number }[]): number => frames.reduce((sum, { ms }) => sum + ms, 0);

/**
 * Keyframes that hold each frame for its time and step to the next with no tween, ending on the last.
 * @param frames - Each frame's style and time (ms)
 * @returns The keyframes, spread over the frames' whole time
 */
export function stepped(frames: { style: Keyframe; ms: number }[]): Keyframe[] {
  const total = timeOf(frames);
  let time = 0;
  const keyframes = frames.map(({ style, ms }) => {
    const keyframe = { ...style, offset: time / total, easing: 'step-end' };
    time += ms;
    return keyframe;
  });
  return [...keyframes, { ...frames[frames.length - 1].style, offset: 1 }];
}

/**
 * Every picture a move's frames draw, which it waits for, showing the cat still if one fails.
 * @param plan - The move
 * @returns The pictures' URLs, like the loop sheet alone for a poof. The effects' picture is in with their sheet
 */
export function moveArt({ frames }: MovePlan): string[] {
  return [...new Set(frames.map((frame) => frame.src))].filter(Boolean);
}

/**
 * A move's frames for one cat, setting off from where it stands.
 * @param move - The move
 * @param id - The cat
 * @param sheet - The cat's sheet, or null if it didn't load, which leaves the cat resting in its pose but for a poof
 * @param fx - The effects' sheet, or null if it didn't load
 * @param here - Where the cat stands from its place, or null for a cat that's just come on screen
 * @param random - A number from 0 to 1 that picks how far a stroll goes
 * @param napping - Whether the cat is asleep, which the poof covers
 * @returns The plan, or null without the sheet it plays from: the cat's, or the effects' for a poof
 */
export function planMove(move: CatMove, id: string, sheet: CatSheet | null, fx: CatSheet | null, here: Offset | null, random: number, napping: boolean): MovePlan | null {
  const once = (frames: MoveFrame[], effect?: string, from = 0): MovePlan => ({
    frames,
    fx: effect && fx ? { src: fx.src, width: fx.width, height: fx.height, from, tone: effect === 'poof' ? 'gray' : 'acc', ...fx.rows[effect] } : null,
  });
  const start = moveStart(move, here);
  const away = start.x !== 0 || start.y !== 0;
  // Gone at the poof's cover frame: until then it looks as it did, standing if it was on its way somewhere.
  if (move === 'poof') {
    if (!fx) return null;
    const { ms } = fx.rows.poof;
    const cover = ms.slice(0, POOF_COVER).reduce((sum, each) => sum + each, 0);
    const look = sheet && away ? play(sheet, 'stand', start)[0] : cell(loopsOf(id), 0, napping ? 2 : 0, start, 0);
    const gone = { ...look, src: '', ms: ms.reduce((sum, each) => sum + each, 0) - cover };
    return once([{ ...look, ms: cover }, gone], 'poof');
  }
  if (!sheet) return null;
  // A walk in heads for its place, mid stride from the right for a cat that's just come on screen. A cat that sets off
  // from somewhere else, like one moving seats, stands and turns first, and one put back before it left only stands.
  if (move === 'walkIn') {
    if (here) return once(away ? leg(sheet, start, PLACE) : play(sheet, 'stand'));
    return once([...walk(sheet, start, PLACE), ...play(sheet, 'turn-left'), ...play(sheet, 'stand')]);
  }
  // A move played in its place walks back there first, from wherever the cat stands.
  const back = away ? leg(sheet, start, PLACE) : [];
  const lead = timeOf(back);
  if (move === 'strollLeft' || move === 'strollRight') {
    const reach = { x: (move === 'strollLeft' ? -1 : 1) * (STROLL.least + Math.floor(random * (STROLL.most - STROLL.least + 1))), y: 0 };
    return once([...back, ...leg(sheet, PLACE, reach), ...leg(sheet, reach, PLACE)]);
  }
  // The slow blink holds every cat's own blink, with a heart.
  if (move === 'slowBlink') return once([...back, beat(id), ...SLOW_BLINK.map((ms, column) => cell(loopsOf(id), column, 1, PLACE, ms))], 'heart', lead + beat(id).ms);
  if (move === 'doze') return once([...back, ...play(sheet, 'doze')]);
  if (move === 'tailFlick') return once([...back, ...play(sheet, 'tail-flick')]);
  if (move === 'hop') return once([...back, ...play(sheet, 'hop')]);
  // A good test, or a gift: a hop with sparkles from the big step up, a gift's as its tile pops.
  if (move === 'cheer' || move === 'giftCheer') {
    const breath = beat(id, move === 'cheer' ? BREATH_MS : GIFT_BEATS.tile);
    return once([...back, breath, ...play(sheet, 'hop')], 'sparkle', lead + breath.ms + sheet.rows.hop.ms[0]);
  }
  // A rough test, or a cat getting up for a moment, in the cafe or on the words card: it stands and stretches, then
  // stands again.
  return once([...back, beat(id), ...play(sheet, 'stand'), ...play(sheet, 'turn-left'), ...play(sheet, 'stretch'), ...play(sheet, 'turn-left'), ...play(sheet, 'stand')]);
}
