import React, { useEffect, useLayoutEffect } from 'react';

import { ResultActions } from './ResultActions';
import { Notices } from '../Notices/Notices';

import { useBreakpoint } from '../../hooks/useBreakpoint';
import { useNextTestKeys } from '../../hooks/useNextTestKeys';
import { useShareImage } from '../../hooks/useShareImage';

import { isFocusLost } from '../../lib/focus';

import type { ShareCard } from './shareCard';

const CLEAR_OF_HEART = 'md:not-has-[.notice-in]:before:min-h-[21px]';

interface ResultLayoutProps {
  image: ShareCard;
  catPerched: boolean;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
  note?: React.ReactNode;
  line?: React.ReactNode;
  practice?: boolean;
  toldId?: string | null;
  onNext: () => void;
  onSameWords?: () => void;
  action?: React.ReactNode;
  children: React.ReactNode;
}

export const ResultLayout: React.FC<ResultLayoutProps> = ({ image, catPerched, headingRef, note, line, practice = false, toldId, onNext, onSameWords, action, children }) => {
  const phone = useBreakpoint() === 'phone';
  const share = useShareImage(image);
  useNextTestKeys(onNext);

  useLayoutEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
  }, [headingRef]);

  useEffect(() => {
    if (isFocusLost()) headingRef.current?.focus({ preventScroll: true });
  }, [phone, headingRef]);

  const actions = <ResultActions share={share} phone={phone} practice={practice} onNext={onNext} onSameWords={onSameWords} action={action} headingRef={headingRef} />;
  const centered = `md:flex-1 md:before:flex-1 md:after:flex-1 ${catPerched ? CLEAR_OF_HEART : ''}`;

  return (
    <section aria-labelledby="result-heading" className={`flex w-full flex-col max-md:mb-auto max-md:pt-5 ${centered}`}>
      <h2 id="result-heading" ref={headingRef} tabIndex={-1} className="sr-only">
        Your result
      </h2>
      <Notices spacing="relative z-tip pb-3 md:pb-6 md:pt-3" toldId={toldId} />
      {children}
      {note}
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
