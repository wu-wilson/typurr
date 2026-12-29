import React from 'react';

import { CatStage } from './CatStage';
import { PanelFrame, useOpened } from './PanelFrame';
import { ButtonLink } from '../common/Button';
import { PageLayout } from '../common/PageLayout';
import { RarityLine } from '../common/RarityStars';
import { Notices } from '../Notices/Notices';

import { CAST_BY_ID, catName } from '../../constants/cats';
import { BOX_COST } from '../../constants/economy';

const NotMetBody: React.FC<{ id: string; choosing: boolean }> = ({ id, choosing }) => {
  const cat = CAST_BY_ID.get(id);
  if (!cat) return null;

  return (
    <div className="flex flex-col gap-3.5 pt-4 md:px-6 md:py-5">
      <div>
        <h2 className="text-name">{cat.name}</h2>
        <RarityLine rarity={cat.rarity}>Locked</RarityLine>
      </div>
      <p className="text-pretty text-body text-ink-2">{cat.name} is still out there. Every box in the shop holds a locked cat, maybe this one.</p>
      <p className="text-small text-ink-3">
        A box is <span className="font-mono">{BOX_COST}</span> kibble.
      </p>
      <ButtonLink to="/shop" size="lg" full variant={choosing ? 'secondary' : 'primary'}>
        Go to the shop
      </ButtonLink>
    </div>
  );
};

const NotMetPage: React.FC<{ id: string; name: string; onClose: () => void }> = ({ id, name, onClose }) => (
  <PageLayout title={name} phoneBar="back" onBack={onClose} notices={false} className="pb-10">
    <section ref={useOpened(id, onClose)} aria-label={`${name}, locked`} tabIndex={-1} className="focus:no-ring">
      <div className="bleed">
        <CatStage id={null} />
      </div>
      <Notices spacing="pt-4" />
      <NotMetBody id={id} choosing={false} />
    </section>
  </PageLayout>
);

interface NotMetProps {
  id: string;
  phone: boolean;
  onClose: () => void;
  choosing?: boolean;
}

export const NotMet: React.FC<NotMetProps> = ({ id, phone, onClose, choosing = false }) => {
  const name = catName(id);

  if (phone) return <NotMetPage id={id} name={name} onClose={onClose} />;
  return (
    <PanelFrame id={id} label={`${name}, locked`} onClose={onClose}>
      <CatStage id={null} onClose={onClose} />
      <NotMetBody id={id} choosing={choosing} />
    </PanelFrame>
  );
};
