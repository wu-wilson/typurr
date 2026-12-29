import React, { useEffect, useState } from 'react';

import { loopsOf, warmSheet } from './catMoves';
import { MovingCat } from './MovingCat';

import { useImageStatus } from '../../hooks/useImageStatus';
import { useReducedMotion } from '../../hooks/useMotion';

import { art, hideBroken } from '../../lib/art';

import { CAT_IDLE_MS, CAT_NAP_MS } from '../../constants/animations';

import type { CatMove, Offset } from './catMoves';

export type CatPose = 'sit' | 'nap' | 'happy' | 'walk';

export function poseSize(pose: CatPose): { width: number; height: number } {
  return { width: pose === 'nap' ? 48 : 32, height: 32 };
}

export function poseArt(id: string, pose: CatPose): string {
  return art(`cats/poses/${id}-${pose === 'nap' ? 'sleep' : pose}.svg`);
}

interface CatSpriteProps {
  id: string;
  pose?: CatPose;
  move?: CatMove;
  onMoved?: () => void;
  from?: Offset;
  carrier?: HTMLElement | null;
  scale?: number;
  label?: string;
  warm?: boolean;
}

export const CatSprite: React.FC<CatSpriteProps> = ({ id, pose = 'sit', move, onMoved, from, carrier, scale = 2, label, warm = false }) => {
  const reduced = useReducedMotion();
  const [delay] = useState(() => -Math.floor(Math.random() * (pose === 'nap' ? CAT_NAP_MS : CAT_IDLE_MS)));
  const loops = pose === 'sit' || pose === 'nap';
  const loopSheet = loopsOf(id).src;
  const posed = poseArt(id, pose);
  const { status } = useImageStatus(loops ? loopSheet : posed);
  const looping = loops ? status !== 'failed' : status !== 'loaded';
  const { width, height } = poseSize(pose);
  const size = { width: width * scale, height: height * scale };
  const offset = { '--d': `${delay}ms` } as React.CSSProperties;

  useEffect(() => {
    if (warm && status !== 'loading' && !reduced) warmSheet(id);
  }, [warm, id, status, reduced]);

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
