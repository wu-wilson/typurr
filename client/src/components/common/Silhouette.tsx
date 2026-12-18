import React from 'react';

import { art } from '../../lib/art';

interface SilhouetteProps {
  /** Whole screen pixels per art pixel, on the sitting pose's 32 square. */
  scale?: number;
}

/**
 * A sitting cat's outline with no color, for a locked cat or one whose picture didn't load.
 * @param props - Its scale
 * @returns The silhouette, which is decorative, so it has no name
 */
export const Silhouette: React.FC<SilhouetteProps> = ({ scale = 2 }) => (
  <i aria-hidden="true" className="sil text-unmet" style={{ width: 32 * scale, height: 32 * scale, maskImage: `url(${art('silhouettes/sit.svg')})` }} />
);
