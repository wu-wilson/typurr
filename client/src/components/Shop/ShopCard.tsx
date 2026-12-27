import React, { useMemo } from 'react';

import { Card } from '../common/Card';
import { CatPerch } from '../common/CatPerch';
import { CatSprite } from '../common/CatSprite';
import { KibbleIcon } from '../common/Kibble';
import { MysteryBox } from '../common/MysteryBox';

import { useBreakpoint } from '../../hooks/useBreakpoint';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { outFirst } from '../../hooks/useOutToggle';
import { usePlayer } from '../../store/player';

import { catName } from '../../constants/cats';

import type { OwnedCat } from '../../types/cat';

const HALVES = {
  left: 'px-[18px] pt-[18px] md:px-[30px] md:pb-6 md:pt-[26px]',
  right: 'px-[18px] pb-4 md:border-l md:border-line-soft md:px-[30px] md:pb-6 md:pt-[26px]',
};

function trio(worn: string | null, cats: OwnedCat[]): string[] {
  const [first, second] = outFirst(cats).filter((id) => id !== worn);
  return [first, worn, second].filter((id): id is string => Boolean(id));
}

interface ShopPerchProps {
  allMet: boolean;
}

const ShopPerch: React.FC<ShopPerchProps> = ({ allMet }) => {
  const phone = useBreakpoint() === 'phone';
  const scale = useMediaQuery('(max-width: 359px)') ? 2 : 3;
  const worn = usePlayer((state) => state.worn);
  const cats = usePlayer((state) => state.cats);
  const group = useMemo(() => (allMet ? trio(worn, cats) : []), [allMet, worn, cats]);
  let gap = 14;
  if (phone) gap = allMet ? 8 : 20;

  return (
    <CatPerch align={phone ? 'center' : 'start'} inset={30} gap={gap}>
      {allMet ? (
        group.map((id) => <CatSprite key={id} id={id} scale={scale} label={`${catName(id)}, sitting`} />)
      ) : (
        <>
          <MysteryBox scale={scale} />
          {worn && <CatSprite id={worn} scale={scale} label={`${catName(worn)}, watching the box`} />}
        </>
      )}
    </CatPerch>
  );
};

interface PriceProps {
  kibble: number;
}

export const Price: React.FC<PriceProps> = ({ kibble }) => {
  const phone = useBreakpoint() === 'phone';

  return (
    <p className="mt-2.5 flex flex-wrap items-center gap-2">
      <KibbleIcon size={phone ? 24 : 26} />
      <span className="font-mono text-price max-md:text-[32px]">{kibble}</span>
      <span className="self-end pb-1 text-small text-ink-3">kibble</span>
    </p>
  );
};

interface HeldProps {
  line: React.ReactNode;
  children: React.ReactNode;
}

export const Held: React.FC<HeldProps> = ({ line, children }) => (
  <div className="relative">
    <div className="invisible">{line}</div>
    <div className="absolute inset-x-0 top-0">{children}</div>
  </div>
);

interface ShopCardProps {
  allMet: boolean;
  left: React.ReactNode;
  right: React.ReactNode;
}

export const ShopCard: React.FC<ShopCardProps> = ({ allMet, left, right }) => (
  <Card className="grid md:grid-cols-2">
    <ShopPerch allMet={allMet} />
    <div className={HALVES.left}>{left}</div>
    <div className={right === null ? 'pb-4 md:hidden' : HALVES.right}>{right}</div>
  </Card>
);
