import React from 'react';

import { ChartInvite, ChartLoading } from './ChartBox';
import { SpeedChart } from './SpeedChart';
import { firstTestCopy, rangeCount, testsIn } from './statsCopy';
import { Card } from '../common/Card';
import { ChartLegend } from '../Results/SpeedChart';

import type { Stats, StatsRange } from '../../types/api';
import type { TestKind } from '../../types/test';

/** Tests the chart shows. */
const CHART_TESTS = 50;

/** The card's padding, a phone's tighter. */
const PAD = 'p-3.5 md:px-5 md:py-[18px]';

interface SpeedSectionProps {
  kind: TestKind;
  range: StatsRange;
  /** The combination's stats over the range, or null while they load. */
  stats: Stats | null;
  /** Whether a load has taken a second. */
  slow: boolean;
}

/**
 * The speed chart's card: the range's last 50 tests under their title and key, then a line on raw against wpm.
 * @param props - The combination, the range, its stats and whether a load has taken a second
 * @returns The card, titled for the range and its count when it holds fewer than 50, like Today, 3 tests, or with no
 *   tests in the range, the invitation to take one
 */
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
  const full = count === 0 || count >= CHART_TESTS;
  return (
    <Card className="min-w-0">
      <section aria-label="Speed" className={`flex flex-col ${PAD}`}>
        <div className="flex items-center gap-3">
          <h2 className="min-w-0 flex-1 text-section max-md:text-[15px]">{full ? `Last ${CHART_TESTS} tests` : rangeCount(range, count)}</h2>
          <ChartLegend />
        </div>
        <div className="mt-3">
          {stats ? <SpeedChart points={stats.recent} span={full ? `over the last ${CHART_TESTS} tests` : `over ${testsIn(range, count)}`} /> : <ChartLoading slow={slow} />}
        </div>
        <p className="mt-2.5 text-label text-ink-3">
          Raw counts every character you end with, wpm only the correct ones.
          <span className="hidden md:inline"> The gap is what unfixed mistakes cost you.</span>
        </p>
      </section>
    </Card>
  );
};
