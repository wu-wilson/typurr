import React from 'react';

import { GRID } from './CafeGrid';
import { CafeHeader } from './CafeHeader';
import { UnmetTile } from './CatTile';
import { StarterCafe } from '../Onboarding/StarterCafe';

import { CAST } from '../../constants/cats';

/**
 * No cats yet: the gray room with the starter boxes, Unlock your first cat, then every cat by name over its silhouette.
 * @returns The empty cafe
 */
export const CafeEmpty: React.FC = () => (
  <>
    <CafeHeader met={0} out={null} />
    <StarterCafe>
      <h2 className="text-message">The cafe's empty</h2>
      <p className="text-small text-ink-3">Three cats are waiting in boxes.</p>
    </StarterCafe>
    <section className="mt-[22px] flex flex-col gap-3 pb-10">
      <h2 className="text-body font-medium">{CAST.length} cats to unlock</h2>
      <div className={GRID}>
        {CAST.map((cat) => (
          <UnmetTile key={cat.id} id={cat.id} />
        ))}
      </div>
    </section>
  </>
);
