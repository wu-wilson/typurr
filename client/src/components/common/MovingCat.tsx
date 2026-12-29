import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';

import { CELL, moveArt, moveStart, planMove, stepped, timeOf, useCatSheet } from './catMoves';

import { useImageStatus } from '../../hooks/useImageStatus';
import { useReducedMotion } from '../../hooks/useMotion';

import type { CatMove, MoveFrame, MovePlan, Offset } from './catMoves';

function artStyle({ src, artSize, artPosition }: MoveFrame, scale: number): { backgroundImage: string; backgroundSize: string; backgroundPosition: string } {
  return {
    backgroundImage: src ? `url(${src})` : 'none',
    backgroundSize: `${artSize[0] * scale}px ${artSize[1] * scale}px`,
    backgroundPosition: `${artPosition[0] * scale}px ${artPosition[1] * scale}px`,
  };
}

const shift = ({ x, y }: Offset, scale: number): string => `translate(${x * scale}px, ${-y * scale}px)`;

function fxFrames({ frames, fx }: MovePlan, scale: number): Keyframe[] {
  if (!fx) return [];
  const hidden = { opacity: 0 };
  const shown = fx.ms.map((ms, column) => ({ style: { opacity: 1, maskPosition: `${-column * CELL.width * scale}px ${-fx.row * CELL.height * scale}px` }, ms }));
  return stepped([{ style: hidden, ms: fx.startMs }, ...shown, { style: hidden, ms: timeOf(frames) - fx.startMs - timeOf(shown) }]);
}

interface SetOff {
  id: string;
  move: CatMove;
  fromKey: string;
  here: Offset | null;
  startedAt: number;
  random: number;
}

interface RoomPoint {
  room: Element;
  x: number;
  y: number;
}

interface LetGo {
  stand: Offset | null;
  point: RoomPoint | null;
  move: CatMove;
  fromKey: string;
  setOff: SetOff | null;
  played: boolean;
}

const LET_GO = new Map<string, LetGo>();

function letGo(id: string, note: LetGo): void {
  LET_GO.set(id, note);
  window.setTimeout(() => {
    if (LET_GO.get(id) === note) LET_GO.delete(id);
  });
}

function standOf(walker: HTMLElement, scale: number): Offset {
  const { transform } = getComputedStyle(walker);
  if (transform === 'none') return { x: 0, y: 0 };
  const matrix = new DOMMatrixReadOnly(transform);
  return { x: Math.round(matrix.m41 / scale), y: Math.round(-matrix.m42 / scale) };
}

function pointOf(element: HTMLElement, scale: number): RoomPoint | null {
  const room = element.closest('[data-room]');
  if (!room) return null;
  const box = element.getBoundingClientRect();
  const frame = room.getBoundingClientRect();
  return { room, x: Math.round((box.left - frame.left) / scale), y: Math.round((frame.bottom - box.bottom) / scale) };
}

function standAfter(last: LetGo | undefined, point: RoomPoint | null): Offset | null {
  if (!last?.stand) return null;
  if (last.point && point && last.point.room === point.room) return { x: last.point.x - point.x, y: last.point.y - point.y };
  return last.stand;
}

interface MovingCatProps {
  id: string;
  move: CatMove;
  width: number;
  height: number;
  napping: boolean;
  scale: number;
  from?: Offset;
  label?: string;
  still: React.ReactElement;
  carrier?: HTMLElement | null;
  onDone?: () => void;
}

export const MovingCat: React.FC<MovingCatProps> = ({ id, move, width, height, napping, scale, from, label, still, carrier = null, onDone }) => {
  const reduced = useReducedMotion();
  const sheet = useCatSheet('cat');
  const fx = useCatSheet('fx');
  const [random] = useState(Math.random);
  const fromX = from?.x;
  const fromY = from?.y;
  const asked = useMemo<Offset | null>(() => (fromX === undefined || fromY === undefined ? null : { x: fromX, y: fromY }), [fromX, fromY]);
  const fromKey = asked ? `${asked.x} ${asked.y}` : '';
  const [played, setPlayed] = useState<string | null>(null);
  const moveKey = `${move} ${fromKey}`;
  const rests = played === moveKey;
  const plan = useMemo(() => {
    if (sheet === undefined || fx === undefined) return undefined;
    return planMove(move, id, sheet, fx, asked, random, napping);
  }, [move, id, sheet, fx, asked, random, napping]);
  const sources = !plan || reduced || rests ? '' : moveArt(plan).join(' ');
  const { status } = useImageStatus(sources);
  const boxRef = useRef<HTMLSpanElement>(null);
  const cellRef = useRef<HTMLElement>(null);
  const fxRef = useRef<HTMLElement>(null);
  const doneRef = useRef(onDone);
  const setOffRef = useRef<SetOff | null>(null);
  const playing = plan && !reduced && !rests && status === 'loaded';

  useLayoutEffect(() => {
    doneRef.current = onDone;
  });

  useLayoutEffect(() => {
    const carrierOnPage = carrier?.isConnected;
    const walker = carrierOnPage ? carrier : boxRef.current;
    if (rests) {
      setOffRef.current = null;
      return () => {
        const gone = move === 'poof' || !walker;
        letGo(id, { stand: gone ? null : { x: 0, y: 0 }, point: gone ? null : pointOf(walker, scale), move, fromKey, setOff: null, played: true });
      };
    }
    const finish = (): void => {
      setPlayed(moveKey);
      doneRef.current?.();
    };
    const last = LET_GO.get(id);
    const point = walker ? pointOf(walker, scale) : null;
    const stand = standAfter(last, point);
    if (last?.move === move && last.fromKey === fromKey && last.played) {
      finish();
      return;
    }
    const ready = !reduced && status === 'loaded';
    const isThisMove = (setOff: SetOff | null | undefined): setOff is SetOff => setOff?.id === id && setOff.move === move && setOff.fromKey === fromKey;
    const carriedOn = reduced ? null : isThisMove(setOffRef.current) ? setOffRef.current : isThisMove(last?.setOff) ? last.setOff : null;
    const here = carriedOn ? carriedOn.here : (stand ?? asked);
    const run = sheet === undefined || fx === undefined ? undefined : planMove(move, id, sheet, fx, here, carriedOn ? carriedOn.random : random, napping);
    const waitingForArt = !reduced && (run === undefined || (run !== null && status === 'loading'));
    setOffRef.current = carriedOn ?? (run && ready ? { id, move, fromKey, here, startedAt: performance.now(), random } : null);
    const setOff = setOffRef.current;
    const napShowsMeanwhile = move === 'doze';
    const animations: (Animation | undefined)[] = [];
    let ended = false;
    if (run && ready && setOff) {
      const options: KeyframeAnimationOptions = { duration: timeOf(run.frames), fill: 'forwards' };
      animations.push(cellRef.current?.animate(stepped(run.frames.map((frame) => ({ style: artStyle(frame, scale), ms: frame.ms }))), options));
      if (run.frames.some((frame) => frame.x !== 0 || frame.y !== 0)) {
        animations.push(walker?.animate(stepped(run.frames.map((frame) => ({ style: { transform: shift(frame, scale) }, ms: frame.ms }))), options));
      }
      if (run.fx) animations.push(fxRef.current?.animate(fxFrames(run, scale), options));
      const elapsed = performance.now() - setOff.startedAt;
      animations.forEach((animation) => {
        if (animation) animation.currentTime = elapsed;
      });
      if (animations[0]) {
        animations[0].onfinish = () => {
          ended = true;
          finish();
        };
      }
    } else if (waitingForArt && !napShowsMeanwhile) {
      const start = moveStart(move, here);
      if (start.x || start.y) animations.push(walker?.animate({ transform: shift(start, scale) }, { fill: 'forwards' }));
    } else {
      finish();
    }
    return () => {
      const away = here !== null && (here.x !== 0 || here.y !== 0);
      const neverSetOff = here === null && waitingForArt;
      const poofEnded = move === 'poof' && ended;
      const poofsInItsSpot = move === 'poof' && !away;
      const gone = !walker || neverSetOff || poofEnded || poofsInItsSpot;
      letGo(id, { stand: gone ? null : standOf(walker, scale), point: gone ? null : pointOf(walker, scale), move, fromKey, setOff: ended ? null : setOff, played: ended });
      animations.forEach((animation) => animation?.cancel());
    };
  }, [id, move, asked, fromKey, sheet, fx, reduced, status, scale, random, napping, carrier, rests]);

  if (!playing) {
    return (
      <span ref={boxRef} className="block">
        {still}
      </span>
    );
  }
  const cellBox = { left: -CELL.poseLeft * scale, top: -CELL.poseTop * scale, width: CELL.width * scale, height: CELL.height * scale };
  const sittingWidth = CELL.width - 2 * CELL.poseLeft;
  const fxLeft = cellBox.left + ((width - sittingWidth) / 2) * scale;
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
