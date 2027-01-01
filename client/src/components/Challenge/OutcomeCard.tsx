import React from 'react';

import { FriendName } from './FriendName';
import { OutcomeChart, OutcomeLegend } from './OutcomeChart';
import { SideCat, SideNumbers } from './OutcomeSide';
import { Headline, ScoreSoFar } from './OutcomeWords';
import { Card } from '../common/Card';
import { CatPerch } from '../common/CatPerch';

import { useBreakpoint } from '../../hooks/useBreakpoint';
import { usePlayer } from '../../store/player';

import { bestFor } from '../../lib/bests';

import type { DoneChallenge } from '../../types/challenge';

interface OutcomeCardProps {
  challenge: DoneChallenge;
  settled?: boolean;
  scoreComing?: boolean;
  best?: boolean;
  newBest?: React.ReactNode;
}

export const OutcomeCard: React.FC<OutcomeCardProps> = ({ challenge, settled = true, scoreComing = false, best = false, newBest }) => {
  const phone = useBreakpoint() === 'phone';
  const worn = usePlayer((state) => state.worn);
  const yourBest = usePlayer((state) => bestFor(state.bests, challenge.kind));
  const { them, wins } = challenge;
  const you = { ...challenge.you, catId: challenge.you.catId ?? worn };
  const youWon = you.wpm > them.wpm;
  const theyWon = them.wpm > you.wpm;
  const cheersForYou = youWon && you.catId === null;
  const legend = <OutcomeLegend name={them.name} className={phone ? 'mt-3' : '-mb-1.5 ml-auto'} />;

  return (
    <Card className="mt-[70px] px-4 pb-3 pt-4 md:mt-24 md:px-7 md:pb-[18px] md:pt-6">
      <CatPerch align="halves" gap={0}>
        <SideCat side={you} cheers={settled ? best || youWon : null} previousBest={yourBest} phone={phone} />
        <SideCat side={them} cheers={settled ? theyWon || cheersForYou : null} phone={phone} />
      </CatPerch>
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-0.5">
        <h3 className="text-balance text-headline max-md:text-[20px]">
          <Headline challenge={challenge} />
        </h3>
        {(wins || scoreComing) && <p className="min-h-[1lh] text-ui text-ink-2 max-md:w-full">{wins && <ScoreSoFar challenge={challenge} />}</p>}
      </div>
      <div className="mt-4 grid grid-cols-2 gap-y-1.5">
        <SideNumbers side={you} label="You" phone={phone} newBest={newBest} className="md:pr-7" />
        <SideNumbers side={them} label={<FriendName name={them.name} />} phone={phone} legend={!phone && legend} className="border-l border-line-soft pl-4 md:pl-7" />
      </div>
      {phone && legend}
      <OutcomeChart you={you} them={them} phone={phone} />
    </Card>
  );
};
