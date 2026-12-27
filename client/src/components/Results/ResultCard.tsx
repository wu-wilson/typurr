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

export const ResultCard: React.FC<ResultCardProps> = ({ result, view, phone }) => {
  const worn = usePlayer((state) => state.worn);
  const scale = usePerchScale();
  const { reaction } = view;
  const lineFits = Boolean(worn) || !phone;

  return (
    <Card className="mt-[70px] px-4 pb-3 pt-4 md:mt-24 md:px-7 md:pb-[18px] md:pt-6">
      <CatPerch align="start">
        {worn ? <CatSprite id={worn} move={reaction.move} scale={scale} label={reaction.label} /> : <BoxRow count={STARTER_BOXES} />}
        {reaction.line && lineFits && (
          <span className="pb-4 text-balance text-small text-ink-2 md:text-ui" style={{ marginLeft: reaction.reach * scale }}>
            {reaction.line}
          </span>
        )}
      </CatPerch>
      <ResultNumbers result={result} best={view.best} />
      <SpeedChart points={result.points} phone={phone} />
      <ResultStats result={result} phone={phone} />
    </Card>
  );
};
