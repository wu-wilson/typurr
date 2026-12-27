import { useEffect, useState } from 'react';

import { loadImage } from '../../hooks/useImageStatus';

import { art } from '../../lib/art';

import { GIFT_BEATS } from '../../constants/animations';
import { API_TIMEOUT_MS } from '../../constants/config';

export const CELL = {
  width: 64,
  height: 40,
  left: 16,
  top: 8,
} as const;

export type CatMove = 'walkIn' | 'poof' | 'strollLeft' | 'strollRight' | 'doze' | 'hop' | 'cheer' | 'giftCheer' | 'stretch' | 'slowBlink' | 'tailFlick';

export interface Offset {
  x: number;
  y: number;
}

const CAT_ROWS = ['tail-flick', 'stand', 'turn-left', 'turn-right', 'walk-left', 'walk-right', 'hop', 'stretch', 'doze'];
const FX_ROWS = ['sparkle', 'heart', 'poof'];

const WALK_IN = 24;

export const STROLL = { least: 8, most: 16 };

export const BODY_REACH = 14;

const POOF_COVER = 2;

const BREATH_MS = 1100;

const SLOW_BLINK = [300, 900, 300];

interface Art {
  src: string;
  width: number;
  height: number;
}

interface CatSheet extends Art {
  rows: Record<string, { row: number; ms: number[] }>;
}

export interface MoveFrame {
  src: string;
  size: [number, number];
  at: [number, number];
  x: number;
  y: number;
  ms: number;
}

interface MoveFx extends Art {
  from: number;
  row: number;
  ms: number[];
  tone: 'acc' | 'gray';
}

export interface MovePlan {
  frames: MoveFrame[];
  fx: MoveFx | null;
}

const SHEETS = new Map<string, CatSheet | null>();
const LOADS = new Map<string, Promise<void>>();

const field = (data: unknown, key: string): unknown => (typeof data === 'object' && data !== null ? Reflect.get(data, key) : undefined);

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

function loadSheet(name: string): Promise<void> {
  let load = LOADS.get(name);
  if (!load) {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), API_TIMEOUT_MS);
    load = fetch(art(`cats/sheets/${name}.json`), { signal: controller.signal, priority: 'low' })
      .then((response) => (response.ok ? response.json() : null))
      .then(async (data: unknown) => {
        const sheet = readSheet(name, data, name === 'fx' ? FX_ROWS : CAT_ROWS);
        if (sheet && name === 'fx') await loadMask(sheet.src, controller.signal);
        else if (sheet) loadImage(sheet.src).catch(() => undefined);
        SHEETS.set(name, sheet);
      })
      .catch(() => SHEETS.set(name, null))
      .then(() => {
        window.clearTimeout(timer);
        if (!SHEETS.get(name)) LOADS.delete(name);
      });
    LOADS.set(name, load);
  }
  return load;
}

export function useCatSheet(name: string): CatSheet | null | undefined {
  const [, setLoaded] = useState(0);
  const sheet = SHEETS.get(name);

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

export function warmSheet(id: string): void {
  loadImage(loopsOf(id).src).catch(() => undefined);
  void loadSheet(id);
  void loadSheet('fx');
}

export function moveStart(move: CatMove, here: Offset | null): Offset {
  return here ?? { x: move === 'walkIn' ? WALK_IN : 0, y: 0 };
}

const cell = (art: Art, column: number, row: number, { x, y }: Offset, ms: number): MoveFrame => ({
  src: art.src,
  size: [art.width, art.height],
  at: [-column * CELL.width, -row * CELL.height],
  x,
  y,
  ms,
});

const PLACE: Offset = { x: 0, y: 0 };

const play = (sheet: CatSheet, name: string, at = PLACE): MoveFrame[] => sheet.rows[name].ms.map((ms, column) => cell(sheet, column, sheet.rows[name].row, at, ms));

export const loopsOf = (id: string): Art => ({ src: art(`cats/loops/${id}.png`), width: 192, height: 120 });

const beat = (id: string, ms = BREATH_MS): MoveFrame => cell(loopsOf(id), 0, 0, PLACE, ms);

const leftward = (from: Offset, to: Offset): boolean => to.x <= from.x;

function walk(sheet: CatSheet, from: Offset, to: Offset): MoveFrame[] {
  const steps = Math.max(Math.abs(to.x - from.x), Math.abs(to.y - from.y));
  const { row, ms } = sheet.rows[leftward(from, to) ? 'walk-left' : 'walk-right'];
  return Array.from({ length: steps }, (_, step) => {
    const along = (step + 1) / steps;
    const at = { x: from.x + Math.round((to.x - from.x) * along), y: from.y + Math.round((to.y - from.y) * along) };
    return cell(sheet, step % ms.length, row, at, ms[step % ms.length]);
  });
}

function leg(sheet: CatSheet, from: Offset, to: Offset): MoveFrame[] {
  const turn = leftward(from, to) ? 'turn-left' : 'turn-right';
  return [...play(sheet, 'stand', from), ...play(sheet, turn, from), ...walk(sheet, from, to), ...play(sheet, turn, to), ...play(sheet, 'stand', to)];
}

export const timeOf = (frames: { ms: number }[]): number => frames.reduce((sum, { ms }) => sum + ms, 0);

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

export function moveArt({ frames }: MovePlan): string[] {
  return [...new Set(frames.map((frame) => frame.src))].filter(Boolean);
}

export function planMove(move: CatMove, id: string, sheet: CatSheet | null, fx: CatSheet | null, here: Offset | null, random: number, napping: boolean): MovePlan | null {
  const once = (frames: MoveFrame[], effect?: string, from = 0): MovePlan => ({
    frames,
    fx: effect && fx ? { src: fx.src, width: fx.width, height: fx.height, from, tone: effect === 'poof' ? 'gray' : 'acc', ...fx.rows[effect] } : null,
  });
  const start = moveStart(move, here);
  const away = start.x !== 0 || start.y !== 0;
  if (move === 'poof') {
    if (!fx) return null;
    const { ms } = fx.rows.poof;
    const cover = ms.slice(0, POOF_COVER).reduce((sum, each) => sum + each, 0);
    const look = sheet && away ? play(sheet, 'stand', start)[0] : cell(loopsOf(id), 0, napping ? 2 : 0, start, 0);
    const gone = { ...look, src: '', ms: ms.reduce((sum, each) => sum + each, 0) - cover };
    return once([{ ...look, ms: cover }, gone], 'poof');
  }
  if (!sheet) return null;
  if (move === 'walkIn') {
    if (here) return once(away ? leg(sheet, start, PLACE) : play(sheet, 'stand'));
    return once([...walk(sheet, start, PLACE), ...play(sheet, 'turn-left'), ...play(sheet, 'stand')]);
  }
  const back = away ? leg(sheet, start, PLACE) : [];
  const lead = timeOf(back);
  if (move === 'strollLeft' || move === 'strollRight') {
    const reach = { x: (move === 'strollLeft' ? -1 : 1) * (STROLL.least + Math.floor(random * (STROLL.most - STROLL.least + 1))), y: 0 };
    return once([...back, ...leg(sheet, PLACE, reach), ...leg(sheet, reach, PLACE)]);
  }
  if (move === 'slowBlink') return once([...back, beat(id), ...SLOW_BLINK.map((ms, column) => cell(loopsOf(id), column, 1, PLACE, ms))], 'heart', lead + beat(id).ms);
  if (move === 'doze') return once([...back, ...play(sheet, 'doze')]);
  if (move === 'tailFlick') return once([...back, ...play(sheet, 'tail-flick')]);
  if (move === 'hop') return once([...back, ...play(sheet, 'hop')]);
  if (move === 'cheer' || move === 'giftCheer') {
    const breath = beat(id, move === 'cheer' ? BREATH_MS : GIFT_BEATS.tile);
    return once([...back, breath, ...play(sheet, 'hop')], 'sparkle', lead + breath.ms + sheet.rows.hop.ms[0]);
  }
  return once([...back, beat(id), ...play(sheet, 'stand'), ...play(sheet, 'turn-left'), ...play(sheet, 'stretch'), ...play(sheet, 'turn-left'), ...play(sheet, 'stand')]);
}
