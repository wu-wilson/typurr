import React from 'react';

import { ChartInvite, ChartLoading } from './ChartStates';
import { SpeedChart } from './SpeedChart';
import { firstTestCopy, rangeCount, testsIn } from './statsCopy';
import { Card } from '../common/Card';
import { ChartLegend } from '../common/ChartPlot';

import type { Stats, StatsRange } from '../../types/api';
import type { TestKind } from '../../types/test';

const CHART_TESTS = 50;

interface SpeedSectionProps {
  kind: TestKind;
  range: StatsRange;
  stats: Stats | null;
  slow: boolean;
}

export const SpeedSection: React.FC<SpeedSectionProps> = ({ kind, range, stats, slow }) => {
  const count = stats?.testCount ?? 0;

  if (stats && count === 0) {
    const invite = firstTestCopy(kind, stats.counts.all > 0 ? range : 'all');
    return (
      <Card>
        <ChartInvite title={invite.title} body={invite.body} button={invite.button} test={kind} />
      </Card>
    );
  }
  const full = !stats || count >= CHART_TESTS;
  return (
    <Card className="grid min-w-0">
      <section aria-label="Speed" className="flex flex-col p-3.5 md:px-5 md:py-[18px]">
        <div className="flex items-center gap-3">
          <h2 className="min-w-0 flex-1 text-section max-md:text-phone">{full ? `Last ${CHART_TESTS} tests` : rangeCount(range, count)}</h2>
          <ChartLegend />
        </div>
        <div className="mt-3 grid min-h-[120px] flex-1 md:min-h-[236px]">
          {stats ? <SpeedChart points={stats.recent} span={full ? `over the last ${CHART_TESTS} tests` : `over ${testsIn(range, count)}`} /> : <ChartLoading slow={slow} />}
        </div>
        <p className="mt-2.5 text-pretty text-label text-ink-3">
          Raw counts every character you end with, wpm only the correct ones.
          <span className="hidden md:inline"> The gap is what unfixed mistakes cost you.</span>
        </p>
      </section>
    </Card>
  );
};
