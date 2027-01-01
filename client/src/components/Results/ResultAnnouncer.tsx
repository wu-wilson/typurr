import React from 'react';

import { PRACTICE_LINE, UNSAVED_LINES } from './kibble';
import { Headline, NoteTitle, ScoreSoFar } from '../Challenge/OutcomeWords';
import { RematchTitle } from '../Challenge/RematchStrip';
import { LiveRegion } from '../common/LiveRegion';

import { savedOf } from '../../hooks/useTestResult';

import { formatPercent, formatSpeed, modePhrase } from '../../lib/format';

import type { ResultView } from '../../hooks/useResultView';
import type { TestResult } from '../../hooks/useTestResult';
import type { Outcome } from '../Challenge/outcome';

function summarize(result: TestResult, { wpm, accuracy, best, news }: ResultView): string {
  const lines = [`${formatSpeed(wpm)} wpm, ${formatPercent(accuracy)} accuracy.`];
  if (best) lines.push(`New best at ${modePhrase(result.input)}.`);
  if (news?.kind === 'kibble' && savedOf(result)?.earned) lines.push(news.lead);
  if (news?.kind === 'practice') lines.push(PRACTICE_LINE);
  if (news?.kind === 'unsaved') lines.push(UNSAVED_LINES[news.reason].title);
  return lines.join(' ');
}

const OutcomeSummary: React.FC<{ outcome: Outcome }> = ({ outcome: { challenge, note } }) => (
  <>
    <Headline challenge={challenge} />{' '}
    {challenge.wins && (
      <>
        <ScoreSoFar challenge={challenge} />.{' '}
      </>
    )}
    {note && (
      <>
        <NoteTitle note={note} name={challenge.them.name} />{' '}
      </>
    )}
  </>
);

interface ResultAnnouncerProps {
  result: TestResult | null;
  view: ResultView | null;
}

export const ResultAnnouncer: React.FC<ResultAnnouncerProps> = ({ result, view }) => {
  const save = result?.save;
  const settling = save?.status === 'saving' || (save?.status === 'failed' && save.retrying);

  return (
    <LiveRegion className="sr-only">
      {result && view && !settling && (
        <>
          {view.outcome && <OutcomeSummary outcome={view.outcome} />}
          {summarize(result, view)}
          {view.rematch && view.rematch.kind !== 'sending' && (
            <>
              {' '}
              <RematchTitle kind={view.rematch.kind} name={view.rematch.name} />
            </>
          )}
        </>
      )}
    </LiveRegion>
  );
};
