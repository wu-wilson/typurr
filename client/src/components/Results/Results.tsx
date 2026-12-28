import React, { useEffect, useLayoutEffect, useMemo, useRef } from 'react';

import { GuestNote } from './GuestNote';
import { KibbleNews } from './KibbleNews';
import { ResultActions } from './ResultActions';
import { ResultCard } from './ResultCard';
import { Notices } from '../Notices/Notices';

import { useBreakpoint } from '../../hooks/useBreakpoint';
import { useResultView } from '../../hooks/useResultView';
import { useShareImage } from '../../hooks/useShareImage';
import { numbersOf } from '../../hooks/useTestResult';
import { usePlayer } from '../../store/player';

import { isFocusLost } from '../../lib/focus';

import type { ShareCard } from './shareCard';
import type { TestResult } from '../../hooks/useTestResult';

const CLEAR_OF_HEART = 'md:not-has-[.notice-in]:before:min-h-[21px]';

interface ResultsProps {
  result: TestResult;
  onNext: () => void;
  onSameWords: () => void;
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
  const card = useMemo<ShareCard>(() => ({ wpm, accuracy, kind: input, best: view.best, catId: worn, finishedAt }), [wpm, accuracy, input, view.best, worn, finishedAt]);
  const share = useShareImage(card);
  const { news } = view;
  const guest = news?.kind === 'guest';
  const showGuestNote = usePlayer((state) => guest && state.notice === null);
  const lineSaysSignedOut = news?.kind === 'unsaved' && news.reason === 'signedOut';
  const sessionNoticeId = usePlayer((state) => (state.notice?.kind === 'sessionEnded' ? state.notice.id : null));

  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    headingRef.current?.focus({ preventScroll: true });
  }, []);

  useLayoutEffect(() => {
    if (lineSaysSignedOut && sessionNoticeId !== null) usePlayer.getState().dismissNotice(sessionNoticeId);
  }, [lineSaysSignedOut, sessionNoticeId]);

  useEffect(() => {
    if (isFocusLost()) headingRef.current?.focus({ preventScroll: true });
  }, [phone]);

  const line = news && news.kind !== 'guest' && <KibbleNews news={news} onMeetFirstCat={onMeetFirstCat} onRetry={onRetry} headingRef={headingRef} />;
  const actions = <ResultActions share={share} phone={phone} practice={news?.kind === 'practice'} onNext={onNext} onSameWords={onSameWords} headingRef={headingRef} />;

  const centered = `md:flex-1 md:before:flex-1 md:after:flex-1 ${worn ? CLEAR_OF_HEART : ''}`;

  return (
    <section aria-labelledby="result-heading" className={`flex w-full flex-col max-md:mb-auto max-md:pt-5 ${centered}`}>
      <h2 id="result-heading" ref={headingRef} tabIndex={-1} className="sr-only">
        Your result
      </h2>
      <Notices spacing="relative z-tip pb-3 md:pb-6 md:pt-3" />
      <ResultCard result={result} view={view} phone={phone} />
      {showGuestNote && <GuestNote />}
      {phone ? (
        <>
          {line && <div className="mt-3 text-small">{line}</div>}
          {actions}
        </>
      ) : (
        <div className="relative mt-4 flex min-h-9 flex-wrap items-center gap-x-4 gap-y-2.5">
          {line && <div className="-my-px min-w-0 grow basis-96 text-small">{line}</div>}
          {actions}
        </div>
      )}
    </section>
  );
};
