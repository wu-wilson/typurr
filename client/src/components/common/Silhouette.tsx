import React from 'react';

import { art } from '../../lib/art';

interface SilhouetteProps {
  scale?: number;
}

export const Silhouette: React.FC<SilhouetteProps> = ({ scale = 2 }) => (
  <i aria-hidden="true" className="sil text-unmet" style={{ width: 32 * scale, height: 32 * scale, maskImage: `url(${art('silhouettes/sit.svg')})` }} />
);
