import React from 'react';
import { Link } from 'react-router';

import { art, hideBroken } from '../../lib/art';

/**
 * The logo, the cast's own head over a keyboard at 1x, and the typurr wordmark in the header's ink, linking home to Type.
 * @returns The brand link, its wordmark 17px in a phone's top bar and 18px from desktop up
 */
export const Brand: React.FC = () => (
  <Link to="/" className="flex min-h-11 flex-none items-center gap-[9px] text-rail-ink">
    <img src={art('brand/logo-mark.svg')} alt="" width={32} height={32} onError={hideBroken} className="pixelated block flex-none" />
    <span className="text-wordmark max-md:text-[17px]">typurr</span>
  </Link>
);
