import React from 'react';
import { Link } from 'react-router';

import { art, hideBroken } from '../../lib/art';

export const Brand: React.FC = () => (
  <Link to="/" className="flex min-h-11 flex-none items-center gap-[9px] text-rail-ink">
    <img src={art('brand/logo-mark.svg')} alt="" width={32} height={32} onError={hideBroken} className="pixelated block flex-none" />
    <span className="text-wordmark max-md:text-[17px]">typurr</span>
  </Link>
);
