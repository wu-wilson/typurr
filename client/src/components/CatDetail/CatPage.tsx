import React, { useRef } from 'react';

import { CatBody } from './CatBody';
import { CatStage } from './CatStage';
import { loopsOf } from '../common/catMoves';
import { PageLayout } from '../common/PageLayout';
import { Notices } from '../Notices/Notices';

import { useBack } from '../../hooks/useBack';
import { useCatNav } from '../../hooks/useCatNav';
import { useImageStatus } from '../../hooks/useImageStatus';

import { catName } from '../../constants/cats';

interface CatPageProps {
  id: string;
  order: string[];
}

export const CatPage: React.FC<CatPageProps> = ({ id, order }) => {
  const catRef = useRef<HTMLSpanElement>(null);
  const back = useBack('/cafe');
  const swipe = useCatNav(id, order, false);
  const picture = useImageStatus(loopsOf(id).src);

  return (
    <PageLayout title={catName(id)} phoneBar="back" onBack={back} notices={false} className="pb-10">
      <div {...swipe} className="bleed touch-pan-y touch-pinch-zoom">
        <CatStage id={id} outline={picture.status === 'failed'} catRef={catRef} />
      </div>
      <Notices spacing="pt-4" />
      <div className="flex flex-col gap-3.5 pt-4">
        <CatBody id={id} picture={picture.status} onRetryPicture={picture.retry} catRef={catRef} />
      </div>
    </PageLayout>
  );
};
