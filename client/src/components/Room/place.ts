import { createContext } from 'react';

import { CAFE } from './cafeLayout';

import type { CSSProperties } from 'react';

export const RoomContext = createContext(2);

export interface Place {
  left?: number;
  right?: number;
  center?: number;
  top?: number;
  bottom?: number;
}

export function placeStyle({ left, right, center, top, bottom }: Place, scale: number, width: number): CSSProperties {
  return {
    position: 'absolute',
    left: center !== undefined ? `calc(50% + ${(center - width / 2) * scale}px)` : left !== undefined ? left * scale : undefined,
    right: right !== undefined ? right * scale : undefined,
    top: top !== undefined ? top * scale : undefined,
    bottom: bottom !== undefined ? (CAFE.floor + bottom) * scale : undefined,
  };
}
