import React from 'react';

import { CatSprite } from '../common/CatSprite';
import { Silhouette } from '../common/Silhouette';

import { CAST_BY_ID } from '../../constants/cats';

/** The cat's scale on the stage. */
const STAGE_SCALE = 4;

interface CatStageProps {
  /** The cat, or null for one not met yet, whose silhouette stands on the wash. */
  id: string | null;
  /** Shows the silhouette instead of the sprite, as when the cat's picture didn't load. */
  outline?: boolean;
  /** The sprite, where a repaint starts. */
  catRef?: React.Ref<HTMLSpanElement>;
  /** Over the stage, like Close. */
  children?: React.ReactNode;
}

/**
 * The top of a cat's page: the cat at 4x on the bottom hairline, on the tint, or a locked cat's silhouette on the wash.
 * @param props - The cat, whether to show its silhouette, its ref, and what sits over the stage
 * @returns The stage, 168px tall in desktop's panel and 170px on a phone
 */
export const CatStage: React.FC<CatStageProps> = ({ id, outline = false, catRef, children }) => {
  const name = id ? (CAST_BY_ID.get(id)?.name ?? id) : '';

  return (
    <div className={`relative flex h-[170px] flex-none items-end justify-center border-b md:h-[168px] ${id ? 'border-tint-line bg-tint' : 'border-line bg-wash'}`}>
      <span ref={catRef} className="block">
        {id && !outline ? <CatSprite id={id} scale={STAGE_SCALE} label={`${name}, sitting`} /> : <Silhouette scale={STAGE_SCALE} />}
      </span>
      {children}
    </div>
  );
};
