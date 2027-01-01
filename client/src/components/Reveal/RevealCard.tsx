import React from 'react';

import { RarityLine } from '../common/RarityStars';
import { Swatches } from '../common/Swatches';

import { CAST_BY_ID, catName } from '../../constants/cats';

interface RevealCardProps {
  cat: string;
  headingId: string;
  line: React.ReactNode;
  actions: React.ReactNode;
  actionsRef: React.Ref<HTMLDivElement>;
  note?: React.ReactNode;
}

export const RevealCard: React.FC<RevealCardProps> = ({ cat, headingId, line, actions, actionsRef, note }) => {
  const info = CAST_BY_ID.get(cat);

  return (
    <>
      <h2 id={headingId} className="text-reveal wrap-anywhere">
        {catName(cat)}
      </h2>
      {info && (
        <>
          <RarityLine rarity={info.rarity} className="mt-1.5 justify-center">
            {info.coat}
          </RarityLine>
          <p className="mt-3 text-pretty text-body text-ink-2">{info.bio}</p>
        </>
      )}
      <div className="mt-3.5 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-2 text-small text-ink-3">
        <Swatches cat={cat} />
        <p>{line}</p>
      </div>
      <div ref={actionsRef} className="mt-5 flex flex-col gap-2.5 md:flex-row md:flex-wrap md:justify-center">
        {actions}
      </div>
      {note}
    </>
  );
};
