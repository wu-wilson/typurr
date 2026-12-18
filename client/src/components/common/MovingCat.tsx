import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';

import { CELL, moveArt, moveStart, planMove, useCatSheet } from './catMoves';

import { useImageStatus } from '../../hooks/useImageStatus';
import { useReducedMotion } from '../../hooks/useMotion';

import type { CatMove, MoveFrame, MovePlan, Offset } from './catMoves';

/**
 * A frame's art behind the cell, in screen pixels, or none once the cat is gone.
 * @param frame - The frame
 * @param scale - Screen pixels per art pixel
 * @returns The cell's background
 */
function artStyle({ src, size, at }: MoveFrame, scale: number): { backgroundImage: string; backgroundSize: string; backgroundPosition: string } {
  return {
    backgroundImage: src ? `url(${src})` : 'none',
    backgroundSize: `${size[0] * scale}px ${size[1] * scale}px`,
    backgroundPosition: `${at[0] * scale}px ${at[1] * scale}px`,
  };
}

/**
 * The transform that puts what walks where the cat stands, in screen pixels.
 * @param at - Where the cat stands from its place, in art pixels
 * @param scale - Screen pixels per art pixel
 * @returns The transform
 */
const shift = ({ x, y }: Offset, scale: number): string => `translate(${x * scale}px, ${-y * scale}px)`;

/**
 * Keyframes that hold each frame for its time and step to the next with no tween, ending on the last.
 * @param frames - Each frame's style and time (ms)
 * @param total - The move's whole time (ms)
 * @returns The keyframes
 */
function stepped(frames: { style: Keyframe; ms: number }[], total: number): Keyframe[] {
  let time = 0;
  const keyframes = frames.map(({ style, ms }) => {
    const keyframe = { ...style, offset: time / total, easing: 'step-end' };
    time += ms;
    return keyframe;
  });
  return [...keyframes, { ...frames[frames.length - 1].style, offset: 1 }];
}

/**
 * How long frames play end to end.
 * @param frames - The frames
 * @returns Their time (ms)
 */
const timeOf = (frames: MoveFrame[]): number => frames.reduce((sum, frame) => sum + frame.ms, 0);

/**
 * The effect's keyframes over the move: hidden, its frames from `fx.png`, then hidden again.
 * @param plan - The move
 * @param total - The move's whole time (ms)
 * @param scale - Screen pixels per art pixel
 * @returns The keyframes, or none for a move with no effect
 */
function fxFrames({ fx }: MovePlan, total: number, scale: number): Keyframe[] {
  if (!fx) return [];
  const hidden = { opacity: 0 };
  const shown = fx.ms.map((ms, column) => ({ style: { opacity: 1, maskPosition: `${-column * CELL.width * scale}px ${-fx.row * CELL.height * scale}px` }, ms }));
  const after = total - fx.from - fx.ms.reduce((sum, ms) => sum + ms, 0);
  return stepped([{ style: hidden, ms: fx.from }, ...shown, { style: hidden, ms: Math.max(0, after) }], total);
}

/** Where, when and from where a move set off, so it carries on from there instead of starting over. */
interface SetOff {
  id: string;
  move: CatMove;
  /** The place it was asked to set off from (`from`), so a new one starts the move over. */
  from: string;
  /** Where the cat stood from its place, or null for a cat that had just come on screen. */
  here: Offset | null;
  at: number;
  random: number;
}

/** Where something stands in a room: the room, and art pixels from the room's bottom left corner. */
interface RoomPoint {
  room: Element;
  x: number;
  y: number;
}

/** A cat as its move let go of it: where it stood, and the move, under way or played. */
interface LetGo {
  /** Where it stood from its place, or null for a cat just come on screen or gone from the room. */
  stand: Offset | null;
  /** Where it stood in its room, so a move from another place there sets off from the same spot. */
  point: RoomPoint | null;
  move: CatMove;
  from: string;
  /** The move's set off while it's under way, or null when it isn't. */
  setOff: SetOff | null;
  played: boolean;
}

/** Each cat as its move let go, kept only for the moment it let go in. */
const LET_GO = new Map<string, LetGo>();

/**
 * Notes a cat as its move lets go, for the move that takes over in the same moment, then forgets it.
 * @param id - The cat
 * @param note - Where it stands, and its move
 */
function letGo(id: string, note: LetGo): void {
  LET_GO.set(id, note);
  // The moment lasts the task, since a window crossing a breakpoint can redraw the page in a few commits, one for each
  // media query, and the same cat drawn again in the new layout can land in a later one.
  setTimeout(() => {
    if (LET_GO.get(id) === note) LET_GO.delete(id);
  });
}

/**
 * Where a cat stands from its place, read off the transform its move left on what walks.
 * @param walker - What the move moved, its transform still applied
 * @param scale - Screen pixels per art pixel
 * @returns Art pixels right of its place and up toward the wall
 */
function standOf(walker: HTMLElement, scale: number): Offset {
  const { transform } = getComputedStyle(walker);
  if (transform === 'none') return { x: 0, y: 0 };
  const matrix = new DOMMatrixReadOnly(transform);
  return { x: Math.round(matrix.m41 / scale), y: Math.round(-matrix.m42 / scale) };
}

/**
 * Where an element stands in the room around it, as drawn.
 * @param element - What walks with the cat
 * @param scale - Screen pixels per art pixel
 * @returns The room and the element's bottom left corner in it, in art pixels, or null outside a room
 */
function pointOf(element: HTMLElement, scale: number): RoomPoint | null {
  const room = element.closest('[data-room]');
  if (!room) return null;
  const box = element.getBoundingClientRect();
  const frame = room.getBoundingClientRect();
  return { room, x: Math.round((box.left - frame.left) / scale), y: Math.round((frame.bottom - box.bottom) / scale) };
}

interface MovingCatProps {
  id: string;
  move: CatMove;
  /** The still pose's box in art pixels, which the cell draws over. */
  width: number;
  height: number;
  /** Asleep, which a poof covers. */
  napping: boolean;
  scale: number;
  /** Where the move sets off from its place when no move hands the cat over, as for a cat leaving its seat. */
  from?: Offset;
  label?: string;
  /** The cat still, shown until the art is in, once the move has played, and when it can't play. */
  still: React.ReactElement;
  /** What walks with the cat, like the link around it with its tag and focus ring. Without one the cat's box walks alone. */
  carrier?: HTMLElement | null;
  /** Called once the move has played, or at once when it can't. */
  onDone?: () => void;
}

/**
 * A cat playing a move from its sheet in whole pixels, every frame held for its time, then resting in its pose.
 * @param props - The cat, its move, its still pose's box, whether it naps, its scale, where the move sets off, its
 *   spoken name, the still cat, what walks with it, and what to do once it's played
 * @returns The cat mid move, setting off from where it stands so it never jumps, or the still cat under Reduce motion,
 *   which ends every move at once, and for a cat with no such move or art that fails to load
 */
export const MovingCat: React.FC<MovingCatProps> = ({ id, move, width, height, napping, scale, from, label, still, carrier = null, onDone }) => {
  const reduced = useReducedMotion();
  const sheet = useCatSheet(id);
  const fx = useCatSheet('fx');
  const [random] = useState(Math.random);
  // The move once it has played, so the cat rests in its pose until it's asked for another.
  const [played, setPlayed] = useState<CatMove | null>(null);
  const rests = played === move;
  // Its two numbers, which stay the same while a parent draws the same place anew.
  const fromX = from?.x;
  const fromY = from?.y;
  const fromKey = fromX === undefined || fromY === undefined ? '' : `${fromX} ${fromY}`;
  // The move as it sets off from `from`, for its first frame and effect. It plays from where the cat stands.
  const plan = useMemo(() => {
    if (sheet === undefined || fx === undefined) return undefined;
    return planMove(move, id, sheet, fx, fromX === undefined || fromY === undefined ? null : { x: fromX, y: fromY }, random, napping);
  }, [move, id, sheet, fx, fromX, fromY, random, napping]);
  const sources = !plan || reduced || rests ? '' : moveArt(plan).join(' ');
  const { status } = useImageStatus(sources);
  const boxRef = useRef<HTMLSpanElement>(null);
  const cellRef = useRef<HTMLElement>(null);
  const fxRef = useRef<HTMLElement>(null);
  // The latest callback, so a parent drawing again doesn't restart the move.
  const doneRef = useRef(onDone);
  // The move under way's set off, kept while its art is on its way and across a new scale or carrier.
  const setOffRef = useRef<SetOff | null>(null);
  const playing = plan && !reduced && !rests && status === 'loaded';

  useLayoutEffect(() => {
    doneRef.current = onDone;
  });

  // Before paint, after the move it takes over from has let go, so the first frame drawn is already this move's and
  // sets off from there.
  useLayoutEffect(() => {
    // The carrier from the cat's last place, like its link as it starts to poof, has left the page until the new one
    // arrives, so until then the cat's box, which stands where it does, walks in its place.
    const walker = carrier?.isConnected ? carrier : boxRef.current;
    if (rests) {
      setOffRef.current = null;
      // Resting in its pose in its place, or gone once it has poofed.
      return () => {
        const gone = move === 'poof' || !walker;
        letGo(id, { stand: gone ? null : { x: 0, y: 0 }, point: gone ? null : pointOf(walker, scale), move, from: fromKey, setOff: null, played: true });
      };
    }
    const finish = (): void => {
      setPlayed(move);
      doneRef.current?.();
    };
    const last = LET_GO.get(id);
    // Where it stands from this place: from the spot it stood on in the same room, which carries it across a new place,
    // or as it stood from its place in another room, as across 768px.
    const point = walker ? pointOf(walker, scale) : null;
    const stand = last?.stand && last.point && point && last.point.room === point.room ? { x: last.point.x - point.x, y: last.point.y - point.y } : (last?.stand ?? null);
    // The same move let go in this moment, like the cat drawn again in another layout: played stays played.
    if (last?.move === move && last.from === fromKey && last.played) {
      finish();
      return undefined;
    }
    const ready = !reduced && status === 'loaded';
    // Carried on across a new scale or carrier, or from the same move let go in this moment, unless Reduce motion ends
    // it.
    const same = (setOff: SetOff | null | undefined): setOff is SetOff => setOff?.id === id && setOff.move === move && setOff.from === fromKey;
    const kept = reduced ? null : same(setOffRef.current) ? setOffRef.current : same(last?.setOff) ? last.setOff : null;
    const here = kept ? kept.here : (stand ?? (fromX === undefined || fromY === undefined ? null : { x: fromX, y: fromY }));
    const run = sheet === undefined || fx === undefined ? undefined : planMove(move, id, sheet, fx, here, kept ? kept.random : random, napping);
    const waiting = !reduced && (run === undefined || (run !== null && status === 'loading'));
    setOffRef.current = kept ?? (run && ready ? { id, move, from: fromKey, here, at: performance.now(), random } : null);
    const setOff = setOffRef.current;
    const animations: (Animation | undefined)[] = [];
    let ended = false;
    if (run && ready && setOff) {
      const total = timeOf(run.frames);
      const options: KeyframeAnimationOptions = { duration: total, fill: 'forwards' };
      animations.push(cellRef.current?.animate(stepped(run.frames.map((frame) => ({ style: artStyle(frame, scale), ms: frame.ms })), total), options));
      if (run.frames.some((frame) => frame.x !== 0 || frame.y !== 0)) {
        animations.push(walker?.animate(stepped(run.frames.map((frame) => ({ style: { transform: shift(frame, scale) }, ms: frame.ms })), total), options));
      }
      if (run.fx) animations.push(fxRef.current?.animate(fxFrames(run, total, scale), options));
      // On the clock it set off on, so a move drawn again at a new scale goes on from where it was.
      const elapsed = performance.now() - setOff.at;
      animations.forEach((animation) => {
        if (animation) animation.currentTime = elapsed;
      });
      if (animations[0]) {
        animations[0].onfinish = () => {
          ended = true;
          finish();
        };
      }
    } else if (waiting) {
      // Stands where it is, or where the move sets off, until its art is in.
      const start = moveStart(move, here);
      if (start.x || start.y) animations.push(walker?.animate({ transform: shift(start, scale) }, { fill: 'forwards' }));
    } else {
      finish();
    }
    return () => {
      // A cat that has only waited for its art is still just come on screen, and one that has poofed is gone. So is one
      // poofing out in its spot, which may be up on the furniture, so if it comes back to another spot it walks in
      // afresh rather than through the air. One poofing out on its way somewhere goes on from where it stood.
      const away = here !== null && (here.x !== 0 || here.y !== 0);
      const gone = !walker || (here === null && waiting) || (move === 'poof' && (ended || !away));
      letGo(id, { stand: gone ? null : standOf(walker, scale), point: gone ? null : pointOf(walker, scale), move, from: fromKey, setOff: ended ? null : setOff, played: ended });
      animations.forEach((animation) => animation?.cancel());
    };
  }, [id, move, fromKey, fromX, fromY, sheet, fx, reduced, status, scale, random, napping, carrier, rests]);

  if (!playing) {
    // In a box of its own, so a cat with no carrier still stands where its move holds it.
    return (
      <span ref={boxRef} className="block">
        {still}
      </span>
    );
  }
  const cellBox = { left: -CELL.left * scale, top: -CELL.top * scale, width: CELL.width * scale, height: CELL.height * scale };
  // Effects are drawn over a sitting cat's box, so over a wider one, like a nap, they move to its middle.
  const fxLeft = cellBox.left + ((width - (CELL.width - 2 * CELL.left)) / 2) * scale;
  return (
    <span
      ref={boxRef}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className="relative block flex-none"
      style={{ width: width * scale, height: height * scale }}
    >
      <i ref={cellRef} className="cat-move" style={{ ...cellBox, ...artStyle(plan.frames[0], scale) }} />
      {plan.fx && (
        <i
          ref={fxRef}
          className="cat-fx"
          style={{
            ...cellBox,
            left: fxLeft,
            maskImage: `url(${plan.fx.src})`,
            maskSize: `${plan.fx.width * scale}px ${plan.fx.height * scale}px`,
            ...(plan.fx.tone === 'gray' ? { backgroundColor: 'var(--ink-3)' } : {}),
          }}
        />
      )}
    </span>
  );
};
