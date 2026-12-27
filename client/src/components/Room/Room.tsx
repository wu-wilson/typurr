import React from 'react';

import { CAFE } from './cafeLayout';
import { RoomContext } from './place';

interface RoomProps {
  scale: number;
  gray: boolean;
  width?: number;
  children: React.ReactNode;
}

export const Room: React.FC<RoomProps> = ({ scale, gray, width = 0, children }) => {
  const px = (art: number): number => art * scale;

  return (
    <div data-room className={`room relative isolate w-full overflow-hidden bg-room-wall ${gray ? 'room-gray' : ''}`} style={{ minWidth: px(width), height: px(CAFE.height) }}>
      <RoomContext value={scale}>
        <div className="absolute inset-x-0 bg-room-rail" style={{ bottom: px(CAFE.floor + 26), height: px(1) }} />
        <div className="absolute inset-x-0 bg-room-wainscot" style={{ bottom: px(CAFE.floor + 2), height: px(24) }} />
        <div className="absolute inset-x-0 bg-room-skirting" style={{ bottom: px(CAFE.floor), height: px(1) }} />
        <div className="absolute inset-x-0 bottom-0 bg-room-floor" style={{ height: px(CAFE.floor) }} />
        {children}
      </RoomContext>
    </div>
  );
};
