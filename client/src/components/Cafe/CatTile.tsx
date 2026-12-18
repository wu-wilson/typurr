import React from 'react';

import { CatStand } from '../common/CatPerch';
import { CatSprite } from '../common/CatSprite';
import { Icon } from '../common/Icon';
import { RarityStars, rarityWord } from '../common/RarityStars';
import { Silhouette } from '../common/Silhouette';

import { CAST_BY_ID } from '../../constants/cats';

import type { Rarity } from '../../constants/cats';

/** How a met cat's tile works: a link to its page, or one big Out checkbox while choosing who's out. */
export type TileMode = 'link' | 'select';

/** Every tile's frame: the sprite on its hairline, the name and a 15px footer, so met and unmet tiles stand alike. */
const FRAME = 'relative flex flex-col items-center gap-[5px] rounded px-1 pb-[9px] pt-[18px] text-center';

/**
 * A tile's rarity stars, top right.
 * @param props - The rarity
 * @returns The stars, hidden from screen readers, since the tile's name says the rarity
 */
const Stars: React.FC<{ rarity: Rarity }> = ({ rarity }) => (
  <span aria-hidden="true" className="absolute right-1.5 top-[5px] flex">
    <RarityStars rarity={rarity} size={11} />
  </span>
);

/**
 * A tile's name, on one line.
 * @param props - The name, and whether the cat is unlocked, in medium weight, and whether it's quiet, in quieter ink, as
 *   a locked cat's is
 * @returns The name
 */
const Name: React.FC<{ children: string; met: boolean; quiet: boolean }> = ({ children, met, quiet }) => (
  <span className={`whitespace-nowrap text-label leading-[1.1] ${met ? 'font-medium' : ''} ${quiet ? 'text-ink-3' : ''}`}>{children}</span>
);

/**
 * The footer's Out box while choosing: ticked in the accent text color, or an empty outline.
 * @param props - Whether it's ticked
 * @returns The box and its word
 */
const OutBox: React.FC<{ on: boolean }> = ({ on }) => (
  <span className="flex items-center gap-[5px] text-ink-2">
    <i aria-hidden="true" className={`grid h-3.5 w-3.5 flex-none place-items-center rounded-xs text-white ${on ? 'bg-acc-t' : 'bg-surface shadow-strong'}`}>
      {on && <Icon name="check" size={11} stroke={2} />}
    </i>
    Out
  </span>
);

interface CatTileProps {
  id: string;
  mode: TileMode;
  /** Out in the cafe, or ticked while choosing. */
  out: boolean;
  /** Its page is open beside the grid. */
  selected: boolean;
  /** Waiting for a seat while the cafe is full, which rings it as selected does. */
  waiting: boolean;
  /** Faded, as a cat at home while another waits for a seat: the cat alone, so its name and Out box stay readable. */
  dimmed: boolean;
  onOpen: (id: string) => void;
  onToggle: (id: string) => void;
}

/**
 * An unlocked cat's tile in the cafe grid: its sprite on a hairline, its name and rarity stars, and Out while it's out.
 * @param props - The cat, how the tile works, its state (on the tint while out, and ringed in the accent while its page
 *   is open or it waits for a seat), and what opening and ticking do
 * @returns A link to the cat's page, or while choosing who's out one checkbox, its footer an Out box or Waiting
 */
export const CatTile: React.FC<CatTileProps> = ({ id, mode, out, selected, waiting, dimmed, onOpen, onToggle }) => {
  const cat = CAST_BY_ID.get(id);
  if (!cat) return null;
  const line = selected || waiting ? 'shadow-picked' : out ? 'shadow-tint' : 'shadow-line hover:shadow-strong';
  const surface = `${out ? 'bg-tint' : 'bg-surface'} ${line}`;
  const body = (
    <>
      <Stars rarity={cat.rarity} />
      <CatStand width={52} className={dimmed ? 'opacity-55' : ''}>
        <CatSprite id={id} />
      </CatStand>
      <Name met quiet={dimmed}>{cat.name}</Name>
    </>
  );

  if (mode === 'select') {
    return (
      <button type="button" role="checkbox" aria-checked={out} aria-label={cat.name} data-cat={id} className={`${FRAME} ${surface}`} onClick={() => onToggle(id)}>
        {body}
        <span className="flex h-[15px] items-center text-caption leading-none">
          {waiting ? <span className="font-medium text-acc-t">Waiting</span> : <OutBox on={out} />}
        </span>
      </button>
    );
  }

  // A plain click opens the cat in place. One with a modifier, like opening a new tab, is left to the browser.
  const handleOpen = (event: React.MouseEvent): void => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    onOpen(id);
  };

  return (
    <a
      href={`/cafe/${id}`}
      aria-label={`${cat.name}, ${rarityWord(cat.rarity)}${out ? ', out' : ''}`}
      data-cat={id}
      className={`${FRAME} ${surface}`}
      onClick={handleOpen}
    >
      {body}
      <span className="flex h-[15px] items-center text-caption font-medium leading-none text-acc-t">{out && 'Out'}</span>
    </a>
  );
};

interface UnmetTileProps {
  id: string;
  /** Its `NotMet` is open beside the grid. */
  selected?: boolean;
  /** Opens `NotMet`. Without it the tile only shows the cat, as before the first cat. */
  onOpen?: (id: string) => void;
}

/**
 * A cat not met yet: its silhouette on the wash, its name in quieter type and its stars, opening `NotMet` in place.
 * @param props - The cat, whether its `NotMet` is open, and what opening it does
 * @returns The tile
 */
export const UnmetTile: React.FC<UnmetTileProps> = ({ id, selected = false, onOpen }) => {
  const cat = CAST_BY_ID.get(id);
  if (!cat) return null;
  const body = (
    <>
      <Stars rarity={cat.rarity} />
      <CatStand width={52} unmet>
        <Silhouette />
      </CatStand>
      <Name met={false} quiet>{cat.name}</Name>
      <span className="h-[15px]" />
    </>
  );

  if (!onOpen) {
    return (
      <div role="img" aria-label={`${cat.name}, ${rarityWord(cat.rarity)}`} className={`${FRAME} bg-wash`}>
        {body}
      </div>
    );
  }
  return (
    <button
      type="button"
      aria-label={`${cat.name}, locked, ${rarityWord(cat.rarity)}`}
      data-unmet={id}
      onClick={() => onOpen(id)}
      className={`${FRAME} bg-wash ${selected ? 'shadow-picked' : 'hover:shadow-strong'}`}
    >
      {body}
    </button>
  );
};
