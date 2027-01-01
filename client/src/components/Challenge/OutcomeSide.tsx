import React from 'react';

import { CatSprite } from '../common/CatSprite';
import { MysteryBox } from '../common/MysteryBox';
import { reactionFor } from '../Results/reaction';
import { ReactionLine } from '../Results/ReactionLine';
import { Percent, ResultStat } from '../Results/ResultStat';

import { usePerchScale } from '../../hooks/usePerchScale';

import { catName } from '../../constants/cats';

import type { Side } from '../../types/challenge';

interface SideCatProps {
  side: Side;
  cheers: boolean | null;
  previousBest?: number | null;
  phone: boolean;
}

export const SideCat: React.FC<SideCatProps> = ({ side: { catId, wpm, accuracy }, cheers, previousBest = null, phone }) => {
  const scale = usePerchScale();
  const reaction = reactionFor({ name: catId && catName(catId), best: cheers, wpm, accuracy, previousBest });

  return (
    <div className="flex min-w-0 items-end gap-3.5 pl-4 md:pl-7">
      {catId ? <CatSprite id={catId} move={reaction.move} scale={scale} label={reaction.label} /> : <MysteryBox scale={2} />}
      {catId && !phone && <ReactionLine reaction={reaction} />}
    </div>
  );
};

interface SideNumbersProps {
  side: Side;
  label: React.ReactNode;
  phone: boolean;
  newBest?: React.ReactNode;
  legend?: React.ReactNode;
  className?: string;
}

export const SideNumbers: React.FC<SideNumbersProps> = ({ side, label, phone, newBest, legend, className = '' }) => (
  <div className={`row-span-2 grid min-w-0 grid-rows-subgrid ${className}`}>
    <div className="flex items-baseline justify-between gap-x-4">
      <h4 className="text-message">{label}</h4>
      {!phone && newBest}
    </div>
    <div className="gap-x-10 md:flex md:flex-wrap md:content-start md:items-end">
      <dl className="flex gap-x-10 gap-y-1.5 max-md:flex-col md:flex-wrap md:items-end">
        <ResultStat label="wpm" valueClassName="mt-1 text-result text-ink max-md:text-[52px]">
          {side.wpm}
        </ResultStat>
        <ResultStat label="accuracy" valueClassName={phone ? undefined : 'mt-1 text-result text-ink-4'}>
          <Percent value={side.accuracy} large={!phone} />
        </ResultStat>
      </dl>
      {legend}
      {phone && newBest}
    </div>
  </div>
);
