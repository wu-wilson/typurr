import React, { useLayoutEffect, useRef } from 'react';

import { ChallengeButton } from './ChallengeButton';
import { GuestNote } from './GuestNote';
import { KibbleNews } from './KibbleNews';
import { NewBest } from './NewBest';
import { ResultCard } from './ResultCard';
import { ResultLayout } from './ResultLayout';
import { AnswerStrip } from '../Challenge/AnswerStrip';
import { OutcomeCard } from '../Challenge/OutcomeCard';
import { RematchButton } from '../Challenge/RematchButton';
import { RematchStrip } from '../Challenge/RematchStrip';

import { useBreakpoint } from '../../hooks/useBreakpoint';
import { usePlayer } from '../../store/player';

import type { ResultView } from '../../hooks/useResultView';
import type { TestResult } from '../../hooks/useTestResult';

interface ResultsProps {
  result: TestResult;
  view: ResultView;
  onNext: () => void;
  onSameWords?: () => void;
  onRetry: () => void;
}

export const Results: React.FC<ResultsProps> = ({ result, view, onNext, onSameWords, onRetry }) => {
  const phone = useBreakpoint() === 'phone';
  const headingRef = useRef<HTMLHeadingElement>(null);
  const worn = usePlayer((state) => state.worn);
  const { input, finishedAt, save } = result;
  const { outcome, rematch, wpm, accuracy, best, news } = view;
  const guest = news?.kind === 'guest';
  const showGuestNote = usePlayer((state) => guest && state.notice === null);
  const lineSaysSignedOut = news?.kind === 'unsaved' && news.reason === 'signedOut';
  const sessionNoticeId = usePlayer((state) => (state.notice?.kind === 'sessionEnded' ? state.notice.id : null));

  useLayoutEffect(() => {
    if (lineSaysSignedOut && sessionNoticeId !== null) usePlayer.getState().dismissNotice(sessionNoticeId);
  }, [lineSaysSignedOut, sessionNoticeId]);

  let card = <ResultCard result={result} view={view} phone={phone} />;
  let note: React.ReactNode = showGuestNote && <GuestNote />;
  let action: React.ReactNode = !result.rematch && <ChallengeButton result={result} phone={phone} />;
  if (rematch) note = <RematchStrip news={rematch} />;
  if (outcome) {
    const { challenge, note: answerNote } = outcome;
    const saving = save.status === 'saving';
    card = (
      <OutcomeCard
        challenge={challenge}
        settled={!saving}
        scoreComing={saving && result.challenge?.rematch}
        best={best}
        newBest={<NewBest result={result} best={best} className="max-md:mt-2" />}
      />
    );
    note = answerNote && <AnswerStrip note={answerNote} challenge={challenge} />;
    const answered = answerNote === 'sent' || answerNote === 'earlier';
    action = (answered || saving) && <RematchButton challenge={challenge} coming={saving} />;
  }

  return (
    <ResultLayout
      image={{ wpm, accuracy, kind: input, best, catId: worn, finishedAt }}
      catPerched={outcome !== null || worn !== null}
      headingRef={headingRef}
      note={note}
      line={news && news.kind !== 'guest' && <KibbleNews news={news} onRetry={onRetry} headingRef={headingRef} />}
      practice={news?.kind === 'practice'}
      toldId={rematch?.kind === 'theirsFirst' ? rematch.id : null}
      onNext={onNext}
      onSameWords={onSameWords}
      action={action}
    >
      {card}
    </ResultLayout>
  );
};
