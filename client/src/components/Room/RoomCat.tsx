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

/** The zzz on fx.png: the sheet's size, its three frames along the first row, each held 700ms, in art pixels. */
const ZZZ = { src: art('cats/sheets/fx.png'), sheet: [384, 160], frames: 3, ms: 700 } as const;

/** Where the zzz's cell sits from a nap's box, in art pixels: over its far shoulder. */
const ZZZ_AT = { left: -13, bottom: 20 };

/**
 * The zzz over a napping cat: fx.png's zzz row through a mask in the look's accent, stepping through its frames.
 * @param props - The room's scale
 * @returns The zzz, held on its first frame under Reduce motion
 */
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
        left: ZZZ_AT.left * scale,
        bottom: ZZZ_AT.bottom * scale,
        opacity: 1,
        maskImage: `url(${ZZZ.src})`,
        maskSize: `${ZZZ.sheet[0] * scale}px ${ZZZ.sheet[1] * scale}px`,
      }}
    />
  );
};

interface RoomCatProps extends Place {
  /** The cat's id in the cast. */
  id: string;
  pose: CatPose;
  /** Something it does over its pose, like walking in or stretching, before it rests in the pose. */
  move?: CatMove;
  /** Called once a move has played, or at once when it can't play. */
  onMoved?: () => void;
  /** Where the move sets off from its place, in art pixels, when no move before it hands the cat over. */
  from?: Offset;
  /** Names the cat by what it's doing, like Miso asleep in the bed. */
  label: string;
  /** Zs over a napping cat. */
  zzz?: boolean;
  /** Makes the cat a link to its page, named in a tag on hover, focus or a first tap. */
  link?: RoomLinkTarget;
}

/**
 * A cat in a room at the room's scale, placed in art pixels by its sprite's box, optionally a link to its page.
 * @param props - The cat, its pose and move, what to do once it's played and where it sets off, where it sits, its
 *   spoken name, its Zs, and where it links
 * @returns The cat
 */
export const RoomCat: React.FC<RoomCatProps> = ({ id, pose, move, onMoved, from, label, zzz = false, link, ...place }) => {
  const scale = useContext(RoomContext);
  // What a walk moves, so the link's tag and focus ring stay with a cat that has walked off its place.
  const [carrier, setCarrier] = useState<HTMLElement | null>(null);
  // Its layer is how far in front of the floor line it stands, so one walking past another draws behind it or over it as
  // it should. One changing spots goes by the spot farther back, and one up on the furniture is behind them all.
  const layer = Math.max(0, -(place.bottom ?? 0) - Math.max(0, from?.y ?? 0));
  // `--raised` is its layer while its tag shows (`RoomLink`), over every cat without one up. React's style type has no key
  // for a custom property.
  const style = { ...placeStyle(place, scale, poseSize(pose).width), zIndex: layer, '--raised': layer + 100 } as React.CSSProperties;
  const sprite = <CatSprite id={id} pose={pose} move={move} onMoved={onMoved} from={from} carrier={carrier} scale={scale} label={link ? undefined : label} />;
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
