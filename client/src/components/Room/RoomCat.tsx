import React, { useContext, useEffect, useRef, useState } from 'react';

import { placeStyle, RoomContext } from './place';
import { RoomLink } from './RoomLink';
import { CELL, stepped } from '../common/catMoves';
import { CatSprite, poseSize } from '../common/CatSprite';

import { useReducedMotion } from '../../hooks/useMotion';

import { art } from '../../lib/art';

import type { Place } from './place';
import type { RoomLinkTarget } from './RoomLink';
import type { CatMove, Offset } from '../common/catMoves';
import type { CatPose } from '../common/CatSprite';

const ZZZ = { src: art('cats/sheets/fx.png'), sheet: [384, 160], frames: 3, ms: 700 } as const;

const ZZZ_FROM_NAP = { left: -13, bottom: 20 };

export const Zzz: React.FC<{ scale: number }> = ({ scale }) => {
  const ref = useRef<HTMLElement>(null);
  const still = useReducedMotion();
  const cell = { width: CELL.width * scale, height: CELL.height * scale };

  useEffect(() => {
    if (still) return;
    const steps = stepped(Array.from({ length: ZZZ.frames }, (_, frame) => ({ style: { maskPosition: `${-frame * cell.width}px 0` }, ms: ZZZ.ms })));
    const animation = ref.current?.animate(steps, { duration: ZZZ.frames * ZZZ.ms, iterations: Infinity });
    return () => animation?.cancel();
  }, [still, cell.width]);

  return (
    <i
      ref={ref}
      aria-hidden="true"
      className="cat-fx"
      style={{
        ...cell,
        left: ZZZ_FROM_NAP.left * scale,
        bottom: ZZZ_FROM_NAP.bottom * scale,
        opacity: 1,
        maskImage: `url(${ZZZ.src})`,
        maskSize: `${ZZZ.sheet[0] * scale}px ${ZZZ.sheet[1] * scale}px`,
      }}
    />
  );
};

interface RoomCatProps extends Place {
  id: string;
  pose: CatPose;
  move?: CatMove;
  onMoved?: () => void;
  from?: Offset;
  label: string;
  zzz?: boolean;
  link?: RoomLinkTarget;
}

export const RoomCat: React.FC<RoomCatProps> = ({ id, pose, move, onMoved, from, label, zzz = false, link, ...place }) => {
  const scale = useContext(RoomContext);
  const [carrier, setCarrier] = useState<HTMLElement | null>(null);
  const farthestBack = (place.bottom ?? 0) + Math.max(0, from?.y ?? 0);
  const layer = Math.max(0, -farthestBack);
  const style = { ...placeStyle(place, scale, poseSize(pose).width), zIndex: layer, '--raised': layer + 100 } as React.CSSProperties;
  const sprite = <CatSprite warm id={id} pose={pose} move={move} onMoved={onMoved} from={from} carrier={carrier} scale={scale} label={link ? undefined : label} />;
  const zs = zzz && <Zzz scale={scale} />;

  if (link) {
    return (
      <RoomLink ref={setCarrier} label={label} style={style} {...link}>
        {sprite}
        {zs}
      </RoomLink>
    );
  }
  return (
    <span ref={setCarrier} style={style}>
      {sprite}
      {zs}
    </span>
  );
};
