import React from 'react';

import { RarityStars } from '../common/RarityStars';
import { Swatches } from '../common/Swatches';

import { CAST_BY_ID } from '../../constants/cats';

interface RevealCardProps {
  cat: string;
  /** Names the heading, which names the dialog once the cat is out. */
  headingId: string;
  /** The line beside the swatches, like Miso brought their colors. */
  line: React.ReactNode;
  /** The buttons: stacked full width on a phone, in a row from desktop up. */
  actions: React.ReactNode;
  /** The buttons' row, scrolled into view as the cat comes out, with focus on its first button. */
  actionsRef: React.Ref<HTMLDivElement>;
  /** A line under the buttons about what they did, like a wear that didn't save. */
  note?: React.ReactNode;
}

/**
 * Who came out of the box, alike for every rarity: the name, the coat and its rarity, the bio, and the coat's colors.
 * @param props - The cat, the heading's id, the line, the buttons and their row's ref, and the line under them
 * @returns The card's contents
 */
export const RevealCard: React.FC<RevealCardProps> = ({ cat, headingId, line, actions, actionsRef, note }) => {
  const info = CAST_BY_ID.get(cat);
  if (!info) return null;

  return (
    <>
      <h2 id={headingId} className="text-reveal">
        {info.name}
      </h2>
      <p className="mt-1.5 flex flex-wrap items-center justify-center gap-x-5 text-small text-ink-3">
        {info.coat}
        <RarityStars rarity={info.rarity} word />
      </p>
      <p className="mt-3 text-body text-ink-2">{info.bio}</p>
      {/* The colors beside one sentence, since the repaint already said the rest. */}
      <div className="mt-3.5 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-2 text-small text-ink-3">
        <Swatches cat={cat} />
        <p>{line}</p>
      </div>
      <div ref={actionsRef} className="mt-5 flex flex-col gap-2.5 md:flex-row md:justify-center">
        {actions}
      </div>
      {note}
    </>
  );
};
