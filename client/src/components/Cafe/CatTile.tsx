import React from 'react';

import { CatStand } from '../common/CatPerch';
import { CatSprite } from '../common/CatSprite';
import { TickBox } from '../common/Checkbox';
import { RarityStars, rarityWord } from '../common/RarityStars';
import { Silhouette } from '../common/Silhouette';

import { openInPlace } from '../../hooks/useCafeNav';

import { CAST_BY_ID } from '../../constants/cats';

import type { Rarity } from '../../constants/cats';

export type TileMode = 'link' | 'select';

const FRAME = 'relative flex flex-col items-center gap-[5px] rounded px-1 pb-[9px] pt-[18px] text-center';

const Stars: React.FC<{ rarity: Rarity }> = ({ rarity }) => (
  <span className="absolute right-1.5 top-[5px] flex">
    <RarityStars rarity={rarity} size={11} />
  </span>
);

const Name: React.FC<{ children: string; met: boolean; quiet: boolean }> = ({ children, met, quiet }) => (
  <span className={`-mx-1 text-label leading-[1.1] wrap-anywhere ${met ? 'font-medium' : ''} ${quiet ? 'text-ink-3' : ''}`}>{children}</span>
);

const OutBox: React.FC<{ on: boolean }> = ({ on }) => (
  <span className="flex items-center gap-[5px] text-ink-2">
    <TickBox checked={on} small />
    Out
  </span>
);

interface CatTileProps {
  id: string;
  mode: TileMode;
  out: boolean;
  selected: boolean;
  waiting: boolean;
  dimmed: boolean;
  onOpen: (id: string) => void;
  onToggle: (id: string) => void;
}

export const CatTile: React.FC<CatTileProps> = ({ id, mode, out, selected, waiting, dimmed, onOpen, onToggle }) => {
  const cat = CAST_BY_ID.get(id);
  if (!cat) return null;
  const line = selected || waiting ? 'shadow-picked' : out ? 'shadow-tint' : 'shadow-line hover:shadow-strong';
  const surface = `${out ? 'bg-tint' : 'bg-surface'} ${line}`;
  const spoken = `${cat.name}, ${rarityWord(cat.rarity)}`;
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
      <button
        type="button"
        role="checkbox"
        aria-checked={out}
        aria-label={`${spoken}${waiting ? ', waiting' : ''}`}
        data-cat={id}
        className={`${FRAME} ${surface}`}
        onClick={() => onToggle(id)}
      >
        {body}
        <span className="flex h-[15px] items-center text-caption leading-none">
          {waiting ? <span className="font-medium text-acc-t">Waiting</span> : <OutBox on={out} />}
        </span>
      </button>
    );
  }

  return (
    <a
      href={`/cafe/${id}`}
      aria-label={`${spoken}${out ? ', out' : ''}`}
      aria-current={selected ? 'page' : undefined}
      data-cat={id}
      className={`${FRAME} ${surface}`}
      onClick={(event) => openInPlace(event, () => onOpen(id))}
    >
      {body}
      <span className="flex h-[15px] items-center text-caption font-medium leading-none text-acc-t">{out && 'Out'}</span>
    </a>
  );
};

interface UnmetTileProps {
  id: string;
  selected?: boolean;
  onOpen?: (id: string) => void;
}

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
      aria-current={selected ? 'true' : undefined}
      data-unmet={id}
      onClick={() => onOpen(id)}
      className={`${FRAME} bg-wash ${selected ? 'shadow-picked' : 'hover:shadow-strong'}`}
    >
      {body}
    </button>
  );
};
