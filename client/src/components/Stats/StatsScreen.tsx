import React, { useEffect, useRef, useState } from 'react';

import { ChartInvite } from './ChartStates';
import { KeyMap } from './KeyMap';
import { SpeedSection } from './SpeedSection';
import { StatCards } from './StatCards';
import { StatsFilters } from './StatsFilters';
import { StatsError, TotalsLine } from './StatsNotes';
import { Card } from '../common/Card';
import { LiveRegion } from '../common/LiveRegion';
import { PageLayout } from '../common/PageLayout';
import { Notices } from '../Notices/Notices';
import { SignInPage } from '../SignIn/SignInPage';

import { useSlowLoad } from '../../hooks/useSlowLoad';
import { useStats } from '../../hooks/useStats';
import { usePlayer } from '../../store/player';

import { bestFor, sameKind } from '../../lib/bests';
import { isFocusLost } from '../../lib/focus';

import type { Stats, StatsRange } from '../../types/api';
import type { TestKind } from '../../types/test';

const NO_STATS: Stats = {
  testCount: 0,
  counts: { today: 0, '7d': 0, '30d': 0, all: 0 },
  best: null,
  last10: null,
  previous10Wpm: null,
  recent: [],
  keys: {},
};

function knownEmpty(range: StatsRange, tried: boolean, counts: Stats['counts'] | null): Stats | null {
  if (!tried) return NO_STATS;
  return counts?.[range] === 0 ? { ...NO_STATS, counts } : null;
}

const BODY = 'mt-2.5 grid gap-2.5 md:mt-4 md:gap-4 min-[1000px]:grid-cols-[minmax(0,1fr)_400px]';

interface HeadProps {
  totals: boolean;
}

const Head: React.FC<HeadProps> = ({ totals }) => (
  <div className="hidden items-baseline gap-3 md:flex">
    <h1 className="text-title">Stats</h1>
    {totals && <TotalsLine />}
  </div>
);

const NothingYet: React.FC = () => (
  <>
    <div className="mt-3 md:mt-5">
      <StatCards stats={NO_STATS} range="all" />
    </div>
    <div className={BODY}>
      <Card>
        <ChartInvite title="Nothing to count yet" body="Take a test and your numbers start here." button="Take a test" />
      </Card>
      <KeyMap kind={{ mode: 'time', length: 30, punctuation: false, numbers: false }} range="all" stats={NO_STATS} empty />
    </div>
  </>
);

const StatsPage: React.FC = () => {
  const defaultTest = usePlayer((state) => state.settings.defaultTest);
  const testCount = usePlayer((state) => state.testCount);
  const [kind, setKind] = useState<TestKind>(() => ({ ...defaultTest, punctuation: false, numbers: false }));
  const [range, setRange] = useState<StatsRange>('all');
  const tried = usePlayer((state) => bestFor(state.bests, kind) !== null);
  const { loaded, loading, error, retry } = useStats(kind, range);
  const slow = useSlowLoad(loading);
  const counts = loaded && loaded.testCount === testCount && sameKind(loaded.kind, kind) ? loaded.stats.counts : null;
  const emptyStats = loading ? knownEmpty(range, tried, counts) : null;
  const stillRight = counts !== null && range === 'all' && loaded?.range === 'all';
  const lastAnswer = loading && slow && !stillRight ? null : loaded;
  const shown = emptyStats ? { kind, range, stats: emptyStats } : (lastAnswer ?? { kind, range, stats: null });
  const filtersRef = useRef<HTMLDivElement>(null);
  const failed = error !== null;
  const hadFailed = useRef(false);

  useEffect(() => {
    if (hadFailed.current && !failed && isFocusLost()) filtersRef.current?.querySelector<HTMLElement>('[aria-pressed="true"]')?.focus();
    hadFailed.current = failed;
  }, [failed]);

  let body: React.ReactNode = null;
  if (testCount === 0) body = <NothingYet />;
  else if (!error) {
    body = (
      <>
        <div ref={filtersRef} className="mt-3 md:mt-5">
          <StatsFilters kind={kind} onKind={setKind} range={range} counts={emptyStats?.counts ?? counts} onRange={setRange} />
        </div>
        <div className="mt-2.5 md:mt-4">
          <StatCards stats={shown.stats} range={shown.range} />
        </div>
        <div className={BODY}>
          <SpeedSection kind={shown.kind} range={shown.range} stats={shown.stats} slow={slow} />
          <KeyMap kind={shown.kind} range={shown.range} stats={shown.stats} />
        </div>
        <TotalsLine className="mt-6 md:hidden" />
      </>
    );
  }

  return (
    <PageLayout title="Stats" notices={false} className="pb-12 md:pt-8">
      <Head totals={testCount > 0} />
      <Notices spacing="pb-2 pt-4" />
      {body}
      <LiveRegion>{testCount > 0 && error && <StatsError kind={kind} error={error} onRetry={retry} />}</LiveRegion>
    </PageLayout>
  );
};

export const StatsScreen: React.FC = () => {
  const signedIn = usePlayer((state) => state.auth === 'signedIn');
  const sub = usePlayer((state) => state.sub);
  return signedIn ? <StatsPage key={sub} /> : <SignInPage title="Stats" line="Stats live in your account. Sign in to start keeping them." />;
};
