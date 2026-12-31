import React, { useLayoutEffect, useRef } from 'react';

import { GuestNote } from './GuestNote';
import { KibbleNews } from './KibbleNews';
import { ResultCard } from './ResultCard';
import { ResultLayout } from './ResultLayout';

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
  const { input, finishedAt } = result;
  const { wpm, accuracy } = numbersOf(result);
  const { news } = view;
  const guest = news?.kind === 'guest';
  const showGuestNote = usePlayer((state) => guest && state.notice === null);
  const lineSaysSignedOut = news?.kind === 'unsaved' && news.reason === 'signedOut';
  const sessionNoticeId = usePlayer((state) => (state.notice?.kind === 'sessionEnded' ? state.notice.id : null));

  useLayoutEffect(() => {
    if (lineSaysSignedOut && sessionNoticeId !== null) usePlayer.getState().dismissNotice(sessionNoticeId);
  }, [lineSaysSignedOut, sessionNoticeId]);

  return (
    <ResultLayout
      image={{ wpm, accuracy, kind: input, best: view.best, catId: worn, finishedAt }}
      catPerched={worn !== null}
      headingRef={headingRef}
      note={showGuestNote && <GuestNote />}
      line={news && news.kind !== 'guest' && <KibbleNews news={news} onMeetFirstCat={onMeetFirstCat} onRetry={onRetry} headingRef={headingRef} />}
      practice={news?.kind === 'practice'}
      onNext={onNext}
      onSameWords={onSameWords}
    >
      <ResultCard result={result} view={view} phone={phone} />
    </ResultLayout>
  );
};
