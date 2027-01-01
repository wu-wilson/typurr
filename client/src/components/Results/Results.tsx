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
import { useResultView } from '../../hooks/useResultView';
import { numbersOf } from '../../hooks/useTestResult';
import { usePlayer } from '../../store/player';

import type { TestResult } from '../../hooks/useTestResult';
import type { Outcome } from '../Challenge/outcome';
import type { RematchNews } from '../Challenge/rematchNews';

interface ResultsProps {
  result: TestResult;
  outcome?: Outcome | null;
  rematch?: RematchNews | null;
  onNext: () => void;
  onSameWords?: () => void;
  onMeetFirstCat: () => void;
  onRetry: () => void;
}

export const Results: React.FC<ResultsProps> = ({ result, outcome = null, rematch = null, onNext, onSameWords, onMeetFirstCat, onRetry }) => {
  const phone = useBreakpoint() === 'phone';
  const headingRef = useRef<HTMLHeadingElement>(null);
  const view = useResultView(result);
  const worn = usePlayer((state) => state.worn);
  const { input, finishedAt, save } = result;
  const { wpm, accuracy } = outcome?.challenge.you ?? numbersOf(result);
  const { news } = view;
  const best = view.best && outcome?.note !== 'earlier';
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
      line={news && news.kind !== 'guest' && <KibbleNews news={news} onMeetFirstCat={onMeetFirstCat} onRetry={onRetry} headingRef={headingRef} />}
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
