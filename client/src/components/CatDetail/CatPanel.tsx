import React, { useRef } from 'react';

import { CatBody } from './CatBody';
import { CatStage } from './CatStage';
import { PanelFrame } from './PanelFrame';
import { loopsOf } from '../common/catMoves';

import { useCafeNav } from '../../hooks/useCafeNav';
import { useCatNav } from '../../hooks/useCatNav';
import { useImageStatus } from '../../hooks/useImageStatus';

import { catName } from '../../constants/cats';

interface CatPanelProps {
  id: string;
  order: string[];
}

export const CatPanel: React.FC<CatPanelProps> = ({ id, order }) => {
  const catRef = useRef<HTMLSpanElement>(null);
  const { close } = useCafeNav();
  const picture = useImageStatus(loopsOf(id).src);
  useCatNav(id, order, true);

  return (
    <PanelFrame id={id} label={catName(id)} onClose={close}>
      <CatStage id={id} outline={picture.status === 'failed'} catRef={catRef} onClose={close} />
      <div className="flex flex-col gap-3.5 px-6 py-5">
        <CatBody id={id} picture={picture.status} onRetryPicture={picture.retry} catRef={catRef} />
      </div>
    </PanelFrame>
  );
};
