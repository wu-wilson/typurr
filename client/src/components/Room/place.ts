import { createContext } from 'react';

import { CAFE } from './cafeLayout';

import type { CSSProperties } from 'react';

/** The scale every prop and cat inside a `Room` draws at: whole screen pixels per art pixel. */
export const RoomContext = createContext(2);

/** Where something sits in a room, in art pixels: one of `left`, `right` or `center`, and one of `top` or `bottom`. */
export interface Place {
  left?: number;
  right?: number;
  /** How far its middle sits right of the room's middle. */
  center?: number;
  /** From the room's top, for things on the wall. */
  top?: number;
  /** From the floor line: 0 stands on it, and a negative number sits in front of it on the floor. */
  bottom?: number;
}

/**
 * The CSS that puts something of a given size at a place in a room.
 * @param place - Where it sits, in art pixels
 * @param scale - The room's scale
 * @param width - Its width in art pixels, which `center` needs
 * @returns Absolute positioning in screen pixels
 */
export function placeStyle({ left, right, center, top, bottom }: Place, scale: number, width: number): CSSProperties {
  return {
    position: 'absolute',
    left: center !== undefined ? `calc(50% + ${(center - width / 2) * scale}px)` : left !== undefined ? left * scale : undefined,
    right: right !== undefined ? right * scale : undefined,
    top: top !== undefined ? top * scale : undefined,
    bottom: bottom !== undefined ? (CAFE.floor + bottom) * scale : undefined,
  };
}
