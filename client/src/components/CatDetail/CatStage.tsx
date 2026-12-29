import React from 'react';

import { CatSprite } from '../common/CatSprite';
import { IconButton } from '../common/IconButton';
import { Silhouette } from '../common/Silhouette';

import { catName } from '../../constants/cats';

const STAGE_SCALE = 4;

interface CatStageProps {
  id: string | null;
  outline?: boolean;
  catRef?: React.Ref<HTMLSpanElement>;
  onClose?: () => void;
}

export const CatStage: React.FC<CatStageProps> = ({ id, outline = false, catRef, onClose }) => (
  <div className={`relative flex h-[170px] flex-none items-end justify-center border-b md:h-[168px] ${id ? 'border-tint-line bg-tint' : 'border-line bg-wash'}`}>
    <span ref={catRef} className="block">
      {id && !outline ? <CatSprite id={id} scale={STAGE_SCALE} label={`${catName(id)}, sitting`} /> : <Silhouette scale={STAGE_SCALE} />}
    </span>
    {onClose && (
      <span className="absolute right-2.5 top-2.5">
        <IconButton icon="close" label="Close" onClick={onClose} />
      </span>
    )}
  </div>
);
