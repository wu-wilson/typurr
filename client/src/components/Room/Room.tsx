import React from 'react';

import { CAFE } from './cafeLayout';
import { RoomContext } from './place';

interface RoomProps {
  /** Whole screen pixels per art pixel, from `useRoomScale`. */
  scale: number;
  /** The gray room, before the first cat and for a guest. The furniture keeps its colors. */
  gray: boolean;
  /** Its least width in art pixels, where its furniture is wider than the screen, so it pans. */
  width?: number;
  /** The furniture (`Prop`) and cats (`RoomCat`), placed in art pixels. */
  children: React.ReactNode;
}

/**
 * The cafe's room at one whole pixel scale, as wide as its band: wall, wainscot, skirting and floor, and what's in it.
 * @param props - The scale, whether it's gray, the least width, and the furniture and cats in it
 * @returns The room, which is decorative, so only its cats are named
 */
export const Room: React.FC<RoomProps> = ({ scale, gray, width = 0, children }) => {
  const px = (art: number): number => art * scale;

  return (
    // Marked as a room, so a cat moving to another place in it can tell where it stood (`MovingCat`). The wall takes the
    // look's tint and the floor stays warm (`.room` in index.css).
    <div data-room className={`room relative w-full overflow-hidden bg-room-wall ${gray ? 'room-gray' : ''}`} style={{ minWidth: px(width), height: px(CAFE.height) }}>
      <RoomContext.Provider value={scale}>
        <div className="absolute inset-0">
          <div aria-hidden="true">
            <div className="absolute inset-x-0 bg-room-rail" style={{ bottom: px(CAFE.floor + 26), height: px(1) }} />
            <div className="absolute inset-x-0 bg-room-wainscot" style={{ bottom: px(CAFE.floor + 2), height: px(24) }} />
            <div className="absolute inset-x-0 bg-room-skirting" style={{ bottom: px(CAFE.floor), height: px(1) }} />
            <div className="absolute inset-x-0 bottom-0 bg-room-floor" style={{ height: px(CAFE.floor) }} />
          </div>
          {children}
        </div>
      </RoomContext.Provider>
    </div>
  );
};
