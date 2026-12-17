import React, { useEffect, useRef } from 'react';

import { CLOSE, PANEL } from './CatPanel';
import { CatStage } from './CatStage';
import { ButtonLink } from '../common/Button';
import { IconButton } from '../common/IconButton';
import { PageLayout } from '../common/PageLayout';
import { RarityStars } from '../common/RarityStars';
import { Notices } from '../Notices/Notices';

import { useEscape } from '../../hooks/useEscape';

import { CAST_BY_ID } from '../../constants/cats';
import { BOX_COST } from '../../constants/economy';

/**
 * What the page says: who, that it's locked, where cats come from, what one costs, and the way to the shop.
 * @param props - The cat, and whether choosing who's out is beside it, which outlines the way to the shop
 * @returns The page's body
 */
const NotMetBody: React.FC<{ id: string; choosing: boolean }> = ({ id, choosing }) => {
  const cat = CAST_BY_ID.get(id);
  if (!cat) return null;

  return (
    <div className="flex flex-col gap-3.5 pt-4 md:px-6 md:pb-5 md:pt-5">
      <div>
        <h2 className="text-name">{cat.name}</h2>
        <p className="flex items-center gap-5 text-small text-ink-3">
          Locked
          <RarityStars rarity={cat.rarity} word />
        </p>
      </div>
      <p className="text-body text-ink-2">{cat.name} is still out there. Every box in the shop holds a locked cat, maybe this one.</p>
      <p className="text-small text-ink-3">
        A box is <span className="font-mono">{BOX_COST}</span> kibble.
      </p>
      <ButtonLink to="/shop" size="lg" full variant={choosing ? 'secondary' : 'primary'}>
        Go to the shop
      </ButtonLink>
    </div>
  );
};

interface NotMetProps {
  /** The cat not met yet. */
  id: string;
  /** A phone's page, or desktop's panel. */
  phone: boolean;
  /** Back to the cafe grid. The URL never changed, so this just closes it. */
  onClose: () => void;
  /** Beside the bar while choosing who's out, whose Done is the one filled button, so Go to the shop takes an outline. */
  choosing?: boolean;
}

/**
 * A cat not met yet, opened in place from its tile so the URL stays the cafe's: a phone's page or desktop's panel.
 * @param props - The cat, the layout, what closes it, and whether choosing is beside it
 * @returns The page or panel
 */
export const NotMet: React.FC<NotMetProps> = ({ id, phone, onClose, choosing = false }) => {
  const ref = useRef<HTMLElement>(null);
  const name = CAST_BY_ID.get(id)?.name ?? id;
  useEscape(onClose);

  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
  }, []);

  if (phone) {
    return (
      // The page's lines sit under the stage, which meets the top bar, as on a cat's page.
      <PageLayout title={name} phoneBar="back" onBack={onClose} notices={false} className="pb-10">
        <section ref={ref} aria-label={`${name}, locked`} tabIndex={-1} className="focus:outline-none">
          <div className="bleed">
            <CatStage id={null} />
          </div>
          <Notices spacing="pt-4" />
          <NotMetBody id={id} choosing={false} />
        </section>
      </PageLayout>
    );
  }
  return (
    <aside ref={ref} aria-label={`${name}, locked`} tabIndex={-1} className={PANEL}>
      <CatStage id={null}>
        <span className={CLOSE}>
          <IconButton icon="close" label="Close" onClick={onClose} />
        </span>
      </CatStage>
      <NotMetBody id={id} choosing={choosing} />
    </aside>
  );
};
