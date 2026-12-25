import React, { useEffect, useState } from 'react';

import { loopsOf, warmSheet } from './catMoves';
import { MovingCat } from './MovingCat';

import { useImageStatus } from '../../hooks/useImageStatus';
import { useReducedMotion } from '../../hooks/useMotion';

import { art, hideBroken } from '../../lib/art';

import { CAT_IDLE_MS, CAT_NAP_MS } from '../../constants/animations';

import type { CatMove, Offset } from './catMoves';

/** How a cat is drawn: sitting (breathes and blinks), napping (breathes), cheering or walking (still poses). */
export type CatPose = 'sit' | 'nap' | 'happy' | 'walk';

/**
 * A pose's sprite size in art pixels. Sitting, cheering and walking are 32 by 32, and the nap is a 48 by 32 curl.
 * @param pose - The pose
 * @returns Its width and height in art pixels
 */
export function poseSize(pose: CatPose): { width: number; height: number } {
  return { width: pose === 'nap' ? 48 : 32, height: 32 };
}

/**
 * A pose's still picture.
 * @param id - The cat's id in the cast
 * @param pose - The pose
 * @returns Its URL
 */
export function poseArt(id: string, pose: CatPose): string {
  return art(`cats/poses/${id}-${pose === 'nap' ? 'sleep' : pose}.svg`);
}

interface CatSpriteProps {
  /** The cat's id in the cast. */
  id: string;
  /** The pose it shows, and rests in once a move has played. */
  pose?: CatPose;
  /** Something it does over its pose, like walking in or dozing off (`catMoves.ts`). */
  move?: CatMove;
  /** Called once a move has played, or at once when it can't play. */
  onMoved?: () => void;
  /** Where the move sets off from its place, in art pixels, when no move before it hands the cat over. */
  from?: Offset;
  /** What walks with the cat, like the link around it with its tag and focus ring. Without one the cat walks alone. */
  carrier?: HTMLElement | null;
  /** Whole screen pixels per art pixel. */
  scale?: number;
  /** Names the cat by its pose, like Miso, sitting. Leave out when text beside it already names the cat. */
  label?: string;
}

/**
 * A cat in its pose at a whole number scale, with any move played over the pose, coming to rest in it.
 * @param props - The cat, its pose, its move, what to do once it's played, where it sets off and what walks with it, its
 *   scale and its spoken name
 * @returns The cat: sitting and napping play their loop sheet, held on its first frame under Reduce motion, or show the
 *   still pose if it can't load. Cheering and walking show their still pose, and sit until it has loaded
 */
export const CatSprite: React.FC<CatSpriteProps> = ({ id, pose = 'sit', move, onMoved, from, carrier, scale = 2, label }) => {
  const reduced = useReducedMotion();
  // Each cat starts from its own point in its loop, so a room never breathes in unison.
  const [delay] = useState(() => -Math.floor(Math.random() * (pose === 'nap' ? CAT_NAP_MS : CAT_IDLE_MS)));
  const loops = pose === 'sit' || pose === 'nap';
  const loopSheet = loopsOf(id).src;
  const posed = poseArt(id, pose);
  const { status } = useImageStatus(loops ? loopSheet : posed);
  const looping = loops ? status !== 'failed' : status !== 'loaded';
  const { width, height } = poseSize(pose);
  const size = { width: width * scale, height: height * scale };
  // A custom property, which React's style type has no key for.
  const offset = { '--d': `${delay}ms` } as React.CSSProperties;

  // Once the cat itself is in, so the sheets its moves play from never hold up what's on screen, like the cafe's
  // furniture, and not under Reduce motion, which plays no move.
  useEffect(() => {
    if (status !== 'loading' && !reduced) warmSheet(id);
  }, [id, status, reduced]);

  const still = looping ? (
    <span
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={`cat-anim ${pose === 'nap' ? 'cat-nap' : 'cat-sit'}`}
      style={{ ...size, ...offset }}
    >
      <i style={{ backgroundImage: `url(${loopSheet})` }} />
    </span>
  ) : (
    // Keyed by its picture, so one that didn't load never hides the next. It may be wider than what it stands on, like a
    // tile's hairline.
    <img
      key={posed}
      src={posed}
      alt={label ?? ''}
      draggable={false}
      onError={hideBroken}
      className="pixelated block max-w-none flex-none"
      style={size}
    />
  );

  if (!move) return still;
  return (
    <MovingCat
      id={id}
      move={move}
      width={width}
      height={height}
      napping={pose === 'nap'}
      scale={scale}
      from={from}
      label={label}
      still={still}
      carrier={carrier}
      onDone={onMoved}
    />
  );
};
