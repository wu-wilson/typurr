import React, { memo } from 'react';

import { NARROW_EDGE_QUERY } from './Shelf';
import { CatPerch } from '../common/CatPerch';
import { CatSprite } from '../common/CatSprite';

import { useBreakpoint } from '../../hooks/useBreakpoint';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { useReducedMotion } from '../../hooks/useMotion';
import { usePerchScale } from '../../hooks/usePerchScale';
import { useStirs } from '../../hooks/useStirs';
import { usePlayer } from '../../store/player';

import { CAST_BY_ID } from '../../constants/cats';

import type { CatMove } from '../common/catMoves';

/** How far a nap reaches right of a sitting cat's box, in art pixels. Lying down stretches the body out from the head. */
const NAP_REACH = 16;

/** What the worn cat does now and then before a test: mostly a tail flick, now and then a slow blink, a stretch or a stroll. */
const STIRS: CatMove[] = ['tailFlick', 'tailFlick', 'tailFlick', 'slowBlink', 'stretch', 'strollLeft'];

/** Its stirs while the starter boxes stand on the shelf, where a stroll would walk into them or their buttons. */
const STIRS_BY_BOXES = STIRS.filter((move) => move !== 'strollLeft');

/** The wait between stirs (ms). */
const STIR_EVERY = { least: 6_000, most: 12_000 };

interface WornCatProps {
  /** Asleep, as while a test runs, waits paused or was left alone. */
  asleep: boolean;
  /** The test, by its run's id, so the cat dozes off afresh at each test's first key. */
  run: number;
  /** Whether the starter boxes stand on the shelf beside it, where it stirs in place. */
  byBoxes: boolean;
}

/**
 * The worn cat on the words card, memoized so a keystroke doesn't redraw it.
 * @param props - Whether it's asleep, the test, and whether boxes stand beside it
 * @returns The cat on its perch, or nothing
 */
const WornCatView: React.FC<WornCatProps> = ({ asleep, run, byBoxes }) => {
  const worn = usePlayer((state) => state.worn);
  const scale = usePerchScale();
  const phone = useBreakpoint() === 'phone';
  const narrow = useMediaQuery(NARROW_EDGE_QUERY);
  const reduced = useReducedMotion();
  const { stir, settle } = useStirs(worn && !asleep ? [{ id: worn, moves: byBoxes ? STIRS_BY_BOXES : STIRS }] : [], reduced, STIR_EVERY);
  const name = worn ? CAST_BY_ID.get(worn)?.name : undefined;
  if (!worn || !name) return null;
  // The nap's box stands at the card's inset, and a sitting cat keeps its head over the napping cat's, so lying down
  // never moves the head. On a narrow phone it stands 8px in, clear of the boxes, and the nap's art still ends short
  // of the card's rounded corner.
  let inset = 32;
  if (phone) inset = narrow ? 8 : 16;

  return (
    <CatPerch inset={asleep ? inset : inset + NAP_REACH * scale}>
      {asleep ? (
        <CatSprite key={run} id={worn} pose="nap" move="doze" scale={scale} label={`${name}, asleep on the card`} />
      ) : (
        <CatSprite id={worn} move={stir?.move} onMoved={settle} scale={scale} label={`${name}, sitting on the card`} />
      )}
    </CatPerch>
  );
};

/**
 * The worn cat on the words card's top edge, sitting and stirring before a test and napping through it.
 * @param props - Whether it's asleep, the test, at whose first key it lies down afresh, and whether boxes stand beside it
 * @returns The cat on its perch, still under Reduce motion, or nothing before the first cat
 */
export const WornCat = memo(WornCatView);
