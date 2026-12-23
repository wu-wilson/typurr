import React, { useEffect, useRef } from 'react';

import { CatStand } from './CatPerch';

import { isFocusLost } from '../../lib/focus';

interface PageStateProps {
  /** What stands on the hairline above the words, like Not found's cat walking off. */
  art: React.ReactNode;
  /** What happened, as the page's h1. */
  title: string;
  /** Takes another page's place with no route change, so its heading takes focus that fell with that page and reads it out. */
  swapsIn?: boolean;
  /** What's safe. */
  children: React.ReactNode;
  /** One way forward: the page's one primary button, and at most a quiet link beside it. */
  actions: React.ReactNode;
}

/**
 * A state that replaces a whole page, like a missing page, one that broke or a deleted account.
 * @param props - The art on its hairline, the heading, whether it takes another page's place, what's safe and the way
 *   forward
 * @returns The state, centered in the column and the space under the header, its way forward full width on a phone
 */
export const PageState: React.FC<PageStateProps> = ({ art, title, swapsIn = false, children, actions }) => {
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (swapsIn && isFocusLost()) headingRef.current?.focus();
  }, [swapsIn]);

  return (
    // It sits 20px above center, and the padding above holds the art off the header in a short window.
    <div className="flex flex-1 flex-col items-center justify-center pb-12 pt-2 text-center">
      <CatStand width="min(480px, 100%)">{art}</CatStand>
      <h1 ref={headingRef} tabIndex={-1} className="mt-7 text-balance text-headline focus:no-ring">
        {title}
      </h1>
      <p className="mt-2 text-balance text-body text-ink-2">{children}</p>
      <div className="mt-[22px] flex w-full flex-col gap-[18px] md:w-auto md:flex-row md:items-center">{actions}</div>
    </div>
  );
};
