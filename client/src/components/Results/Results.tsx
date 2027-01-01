import React, { useLayoutEffect, useRef } from 'react';

import { ChallengeButton } from './ChallengeButton';
import { GuestNote } from './GuestNote';
import { KibbleNews } from './KibbleNews';
import { NewBest } from './NewBest';
import { ResultCard } from './ResultCard';
import { ResultLayout } from './ResultLayout';
import { AnswerStrip } from '../Challenge/AnswerStrip';
import { outcomeOf } from '../Challenge/outcome';
import { OutcomeCard } from '../Challenge/OutcomeCard';

import { useBreakpoint } from '../../hooks/useBreakpoint';
import { useResultView } from '../../hooks/useResultView';
import { numbersOf } from '../../hooks/useTestResult';
import { usePlayer } from '../../store/player';

import type { TestResult } from '../../hooks/useTestResult';

interface ResultsProps {
  result: TestResult;
  onNext: () => void;
  onSameWords?: () => void;
  onMeetFirstCat: () => void;
  onRetry: () => void;
}

export const Results: React.FC<ResultsProps> = ({ result, onNext, onSameWords, onMeetFirstCat, onRetry }) => {
  const phone = useBreakpoint() === 'phone';
  const headingRef = useRef<HTMLHeadingElement>(null);
  const view = useResultView(result);
  const worn = usePlayer((state) => state.worn);
  const sub = usePlayer((state) => state.sub);
  const { input, finishedAt, save } = result;
  const outcome = outcomeOf(result, sub);
  const { wpm, accuracy } = outcome?.challenge.you ?? numbersOf(result);
  const { news } = view;
  const guest = news?.kind === 'guest';
  const showGuestNote = usePlayer((state) => guest && state.notice === null);
  const lineSaysSignedOut = news?.kind === 'unsaved' && news.reason === 'signedOut';
  const sessionNoticeId = usePlayer((state) => (state.notice?.kind === 'sessionEnded' ? state.notice.id : null));

  useLayoutEffect(() => {
    if (lineSaysSignedOut && sessionNoticeId !== null) usePlayer.getState().dismissNotice(sessionNoticeId);
  }, [lineSaysSignedOut, sessionNoticeId]);

  let card = <ResultCard result={result} view={view} phone={phone} />;
  let note: React.ReactNode = showGuestNote && <GuestNote />;
  if (outcome) {
    const { challenge, note: answerNote } = outcome;
    const saving = save.status === 'saving';
    card = (
      <OutcomeCard
        challenge={challenge}
        settled={!saving}
        scoreComing={saving && result.challenge?.rematch}
        best={view.best}
        newBest={<NewBest result={result} best={view.best} className="max-md:mt-2" />}
      />
    );
    note = answerNote && <AnswerStrip note={answerNote} name={challenge.them.name} />;
  }

  return (
    <ResultLayout
      image={{ wpm, accuracy, kind: input, best: view.best, catId: worn, finishedAt }}
      catPerched={outcome !== null || worn !== null}
      headingRef={headingRef}
      note={note}
      line={news && news.kind !== 'guest' && <KibbleNews news={news} onMeetFirstCat={onMeetFirstCat} onRetry={onRetry} headingRef={headingRef} />}
      practice={news?.kind === 'practice'}
      onNext={onNext}
      onSameWords={onSameWords}
      action={!result.challenge && <ChallengeButton result={result} phone={phone} />}
    >
      {card}
    </ResultLayout>
  );
};
