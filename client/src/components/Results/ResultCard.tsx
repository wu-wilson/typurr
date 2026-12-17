import React from 'react';

import { ResultNumbers } from './ResultNumbers';
import { ResultStats } from './ResultStats';
import { SpeedChart } from './SpeedChart';
import { Card } from '../common/Card';
import { CatPerch } from '../common/CatPerch';
import { CatSprite } from '../common/CatSprite';
import { BoxRow } from '../Onboarding/BoxRow';

import { usePerchScale } from '../../hooks/usePerchScale';
import { usePlayer } from '../../store/player';

import { STARTER_BOXES } from '../../constants/economy';

import type { ResultView } from '../../hooks/useResultView';
import type { TestResult } from '../../hooks/useTestResult';

interface ResultCardProps {
  result: TestResult;
  view: ResultView;
  phone: boolean;
}

/**
 * The results card: the figures and New best, the speed chart, then the facts, with the worn cat on its top edge.
 * @param props - The result, what it shows beyond its numbers and whether it's a phone
 * @returns The card, under the 96px (70 on a phone) kept for the cat and its line
 */
export const ResultCard: React.FC<ResultCardProps> = ({ result, view, phone }) => {
  const worn = usePlayer((state) => state.worn);
  const scale = usePerchScale();
  const { reaction } = view;
  const cat = worn && reaction.label ? { id: worn, label: reaction.label } : null;

  // The cat reacts, a cheer, a stretch or a slow blink, then sits again. Before the first cat the starter boxes stand
  // there, by the empty bed's line from desktop up.
  return (
    <Card className="mt-[70px] px-4 pb-3 pt-4 md:mt-24 md:px-7 md:pb-[18px] md:pt-6">
      <CatPerch align="start">
        {cat ? <CatSprite id={cat.id} move={reaction.move} scale={scale} label={cat.label} /> : <BoxRow count={STARTER_BOXES} />}
        {/* The line stands 16px over the edge, clear of how far the move reaches. A phone's boxes leave it no room. */}
        {reaction.line && (cat || !phone) && (
          <span className="pb-4 text-balance text-small text-ink-2 md:text-ui" style={{ marginLeft: reaction.reach * scale }}>
            {reaction.line}
          </span>
        )}
      </CatPerch>
      <ResultNumbers result={result} best={view.best} />
      <SpeedChart points={result.finished.points} phone={phone} />
      <ResultStats result={result} phone={phone} />
    </Card>
  );
};
