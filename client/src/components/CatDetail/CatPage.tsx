import React, { useRef } from 'react';

import { CatBody } from './CatBody';
import { CatStage } from './CatStage';
import { PageLayout } from '../common/PageLayout';
import { Notices } from '../Notices/Notices';

import { useBack } from '../../hooks/useBack';
import { useCatNav } from '../../hooks/useCatNav';
import { useImageStatus } from '../../hooks/useImageStatus';
import { middleOf } from '../../hooks/useLookWipe';
import { useWear } from '../../hooks/useWear';

import { art } from '../../lib/art';

import { CAST_BY_ID } from '../../constants/cats';

interface CatPageProps {
  id: string;
  /** Every met cat in the cafe grid's order. */
  order: string[];
}

/**
 * A cat's page on a phone, under a back bar with its name: the stage edge to edge, then the page's body.
 * @param props - The cat, and the grid's order, which a sideways swipe on the stage follows
 * @returns The page
 */
export const CatPage: React.FC<CatPageProps> = ({ id, order }) => {
  const catRef = useRef<HTMLSpanElement>(null);
  const back = useBack('/cafe');
  const swipe = useCatNav(id, order, false);
  const picture = useImageStatus(art(`cats/loops/${id}.png`));
  const wear = useWear();

  return (
    <PageLayout title={CAST_BY_ID.get(id)?.name ?? id} phoneBar="back" onBack={back} notices={false} className="pb-10">
      <div {...swipe} className="bleed touch-pan-y">
        <CatStage id={id} outline={picture.status === 'failed'} catRef={catRef} />
      </div>
      <Notices spacing="pt-4" />
      <div className="flex flex-col gap-3.5 pt-4">
        <CatBody id={id} picture={picture.status} onRetryPicture={picture.retry} onWear={() => wear(id, middleOf(catRef.current))} />
      </div>
    </PageLayout>
  );
};
