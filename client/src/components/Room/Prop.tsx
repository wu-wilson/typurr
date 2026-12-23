import React, { useContext } from 'react';

import { placeStyle, RoomContext } from './place';

import { art, hideBroken } from '../../lib/art';

import type { Place } from './place';

/** The room's flat furniture, with each piece's size in art pixels. */
const ART = {
  window: { src: art('cafe/window.svg'), width: 40, height: 38 },
  hanging: { src: art('cafe/hanging.svg'), width: 16, height: 30 },
  framepaw: { src: art('cafe/framepaw.svg'), width: 16, height: 16 },
  bookshelf: { src: art('cafe/bookshelf.svg'), width: 28, height: 46 },
  monstera: { src: art('cafe/monstera.svg'), width: 24, height: 34 },
  rug: { src: art('cafe/rug.svg'), width: 64, height: 12 },
  tower: { src: art('cafe/tower.svg'), width: 30, height: 60 },
  counter: { src: art('cafe/counter.svg'), width: 48, height: 34 },
  bowls: { src: art('cafe/bowls.svg'), width: 24, height: 7 },
  bed2: { src: art('cafe/bed2.svg'), width: 100, height: 26 },
  wallshelf: { src: art('cafe/wallshelf.svg'), width: 40, height: 18 },
  clock: { src: art('cafe/clock.svg'), width: 14, height: 14 },
  lamp: { src: art('cafe/lamp.svg'), width: 16, height: 58 },
  armchair: { src: art('cafe/armchair.svg'), width: 46, height: 32 },
  sidetable: { src: art('cafe/sidetable.svg'), width: 22, height: 24 },
} as const;

/** A piece of furniture. */
export type PropArt = keyof typeof ART;

interface PropProps extends Place {
  art: PropArt;
}

/**
 * A piece of furniture in a room, drawn at its footprint times the room's scale, so it lands on whole pixels.
 * @param props - The prop and where it sits, in art pixels
 * @returns The prop, which is decorative, so it has no name
 */
export const Prop: React.FC<PropProps> = ({ art, ...place }) => {
  const scale = useContext(RoomContext);
  const { src, width, height } = ART[art];

  return (
    <img
      src={src}
      alt=""
      draggable={false}
      onError={hideBroken}
      className="block"
      style={{ ...placeStyle(place, scale, width), width: width * scale, height: height * scale }}
    />
  );
};
