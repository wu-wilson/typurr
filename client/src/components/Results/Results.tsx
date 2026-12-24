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

interface ResultsProps {
  result: TestResult;
  onNext: () => void;
  onSameWords: () => void;
  /** Opens the starter boxes, before the first cat. */
  onMeetFirstCat: () => void;
  /** Sends a test that didn't save again. */
  onRetry: () => void;
}

/**
 * The results in place after each test: the card with the worn cat reacting, a guest's note, the news and the actions.
 * @param props - The result and what Next test, Same words, Unlock your first cat and Try again do
 * @returns The results
 */
export const Results: React.FC<ResultsProps> = ({ result, onNext, onSameWords, onMeetFirstCat, onRetry }) => {
  const phone = useBreakpoint() === 'phone';
  const headingRef = useRef<HTMLHeadingElement>(null);
  const view = useResultView(result);
  // The image draws the cat on the card, worn now, as after a guest signs in from the note to an account with cats.
  const worn = usePlayer((state) => state.worn);
  const { input, finishedAt } = result;
  const { wpm, accuracy } = numbersOf(result);
  const card = useMemo<ShareCard>(() => ({ wpm, accuracy, kind: input, best: view.best, catId: worn, finishedAt }), [wpm, accuracy, input, view.best, worn, finishedAt]);
  const share = useShareImage(card);
  const { news } = view;
  const guest = news?.kind === 'guest';
  // A guest's note waits while a line says the session ended, as it can over a test from before the first cat, since the
  // two would push Next test off a short window.
  const noted = usePlayer((state) => guest && state.notice === null);
  const signedOut = news?.kind === 'unsaved' && news.reason === 'signedOut';
  const sessionLine = usePlayer((state) => (state.notice?.kind === 'sessionEnded' ? state.notice.id : null));

  // Before paint they open at the top, as a new screen does, wherever the test left the page, with the cat over the
  // card whole under the sticky header. A window too short for them keeps Next test below the fold.
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    headingRef.current?.focus({ preventScroll: true });
  }, []);

  // A test the session ended on says so in its own line with Sign in, however the session ended, so the page's
  // message about the session goes rather than say it twice.
  useLayoutEffect(() => {
    if (signedOut && sessionLine !== null) usePlayer.getState().dismissNotice(sessionLine);
  }, [signedOut, sessionLine]);

  // A phone turned on its side, or a window crossing 768px, swaps the layout and what had focus in it, so focus falls
  // back to the heading rather than to the page.
  useEffect(() => {
    if (isFocusLost()) headingRef.current?.focus({ preventScroll: true });
  }, [phone]);

  // A guest's note sits under the card instead.
  const line = news && news.kind !== 'guest' && <KibbleNews news={news} onMeetFirstCat={onMeetFirstCat} onRetry={onRetry} headingRef={headingRef} />;
  const actions = <ResultActions share={share} phone={phone} onNext={onNext} onSameWords={onSameWords} headingRef={headingRef} />;

  // From desktop up they stand in the middle of the space under the header, as the test does. The worn cat keeps at least
  // 21px over it, as far as a slow blink's heart rises, unless a message there keeps room of its own.
  const room = `md:flex-1 md:before:flex-1 md:after:flex-1 ${worn ? 'md:not-has-[.notice-in]:before:min-h-[21px]' : ''}`;

  return (
    <section aria-labelledby="result-heading" className={`flex w-full flex-col max-md:mb-auto max-md:pt-5 ${room}`}>
      <h2 id="result-heading" ref={headingRef} tabIndex={-1} className="sr-only">
        Your result
      </h2>
      {/* The page's message sits at the top, so Save image's line hangs right under the actions. It stands clear of the
          top of the cat's frame, where a hop, sparkles or a heart can reach, and off the header in a short window. */}
      <Notices spacing="pb-3 md:pb-6 md:pt-3" />
      <ResultCard result={result} view={view} phone={phone} />
      {noted && <GuestNote />}
      {phone ? (
        <>
          {/* The line keeps its room while the test saves, so Next test stays put as it comes. */}
          {line && <div className="mt-3 min-h-lh text-small">{line}</div>}
          {actions}
        </>
      ) : (
        // A long kibble line wraps beside the actions, and only a narrow window drops them below it, still at the end. With
        // no line, as for a guest, they keep the row to themselves. Save image's line hangs from the row.
        <div className="relative mt-4 flex min-h-9 flex-wrap items-center gap-x-4 gap-y-2.5">
          {/* The line keeps its room while the test saves, and its margins let two lines fit in the actions' height, so
              neither moves the results as it comes. The row's gap makes up for the margins where the actions drop below. */}
          {line && <div className="-my-px min-h-lh min-w-0 grow basis-96 text-small">{line}</div>}
          {actions}
        </div>
      )}
    </section>
  );
};
