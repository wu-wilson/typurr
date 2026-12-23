import React, { useEffect, useRef, useState } from 'react';

import { ChartInvite } from './ChartBox';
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

/** A combination with no tests, for the page before any test, and for a range known to hold none. */
const NO_STATS: Stats = {
  testCount: 0,
  counts: { today: 0, '7d': 0, '30d': 0, all: 0 },
  best: null,
  last10: null,
  previous10Wpm: null,
  recent: [],
  keys: {},
};

/**
 * Works out a range's stats before its answer comes, when it's already known to hold no test.
 * @param range - The range
 * @param tried - Whether the combination has a test at all, as the account's bests say
 * @param counts - The combination's tests in each range, or null before an answer for it
 * @returns The range's stats with no tests, or null when it may hold some
 */
function knownEmpty(range: StatsRange, tried: boolean, counts: Stats['counts'] | null): Stats | null {
  if (!tried) return NO_STATS;
  return counts?.[range] === 0 ? { ...NO_STATS, counts } : null;
}

/** The chart's card and the key map's, side by side once both fit, with the key map 400px wide. */
const BODY = 'mt-2.5 grid gap-2.5 md:mt-4 md:gap-4 min-[1000px]:grid-cols-[minmax(0,1fr)_400px]';

interface HeadProps {
  /** The totals beside the title, once there's a test. */
  totals: boolean;
}

/**
 * Desktop's head: the title, with the totals beside it.
 * @param props - Whether the totals show
 * @returns The head, hidden on a phone, whose top bar holds the title
 */
const Head: React.FC<HeadProps> = ({ totals }) => (
  <div className="hidden items-baseline gap-3 md:flex">
    <h1 className="text-title">Stats</h1>
    {totals && <TotalsLine />}
  </div>
);

/**
 * Stats before any test, in the page's real shape with every number saying none yet.
 * @returns The page's content, with one button in the chart's card and a plain keyboard previewing what's coming, and
 *   no filters until there's a test to sort
 */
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

/**
 * The signed in page: the filters, the numbers, the chart and the key map, or the page before any test.
 * @returns The page
 */
const StatsPage: React.FC = () => {
  const defaultTest = usePlayer((state) => state.settings.defaultTest);
  const testCount = usePlayer((state) => state.testCount);
  const [kind, setKind] = useState<TestKind>(() => ({ ...defaultTest, punctuation: false, numbers: false }));
  const [range, setRange] = useState<StatsRange>('all');
  const tried = usePlayer((state) => bestFor(state.bests, kind) !== null);
  const { loaded, loading, error, retry } = useStats(kind, range);
  const slow = useSlowLoad(loading);
  // Tests in each range of the combination picked. An answer counts all its ranges, so only a new combination waits.
  const counts = loaded && sameKind(loaded.kind, kind) ? loaded.stats.counts : null;
  // A range known to hold no test shows so at once, in its final shape. Otherwise a fast load swaps the numbers in
  // place, and one past a second falls back to the quiet bars. Until then they keep the filters they answered, so a
  // combination just picked is never called empty before it's known to be.
  const known = loading ? knownEmpty(range, tried, counts) : null;
  const shown = known ? { kind, range, stats: known } : loaded && !(loading && slow) ? loaded : { kind, range, stats: null };
  const filtersRef = useRef<HTMLDivElement>(null);
  const failed = error !== null;
  const hadFailed = useRef(false);

  // Try again goes as the page comes back to load again, pressed or not, as when another tab saves a test, so focus that
  // fell with it moves to the mode it's loading.
  useEffect(() => {
    if (hadFailed.current && !failed && isFocusLost()) filtersRef.current?.querySelector<HTMLElement>('[aria-pressed="true"]')?.focus();
    hadFailed.current = failed;
  }, [failed]);

  // A load that didn't work shows the head alone, with the error under it.
  let body: React.ReactNode = null;
  if (testCount === 0) body = <NothingYet />;
  else if (!error) {
    body = (
      <>
        <div ref={filtersRef} className="mt-3 md:mt-5">
          <StatsFilters kind={kind} onKind={setKind} range={range} counts={known?.counts ?? counts} onRange={setRange} />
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
    // The page places its own message, under its title.
    <PageLayout title="Stats" notices={false} className="pb-12 md:pt-8">
      <Head totals={testCount > 0} />
      <Notices spacing="pb-2 pt-4" />
      {body}
      <LiveRegion>{testCount > 0 && error && <StatsError kind={kind} error={error} onRetry={retry} />}</LiveRegion>
    </PageLayout>
  );
};

/**
 * Stats, split by mode, since a 15 second best and a 100 word best are different sports.
 * @returns The stats page, or for a guest the sign in page, since stats live in the account
 */
export const StatsScreen: React.FC = () => {
  const signedIn = usePlayer((state) => state.auth === 'signedIn');
  const sub = usePlayer((state) => state.sub);
  // Another account, signed in from another tab, gets the page fresh, from its own default test and all time.
  return signedIn ? <StatsPage key={sub} /> : <SignInPage title="Stats" line="Stats live in your account. Sign in to start keeping them." />;
};
