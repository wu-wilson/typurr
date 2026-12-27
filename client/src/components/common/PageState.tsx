import React, { useEffect, useRef } from 'react';

import { CatStand } from './CatPerch';

import { isFocusLost } from '../../lib/focus';

interface PageStateProps {
  art: React.ReactNode;
  title: string;
  swapsIn?: boolean;
  children: React.ReactNode;
  actions: React.ReactNode;
}

export const PageState: React.FC<PageStateProps> = ({ art, title, swapsIn = false, children, actions }) => {
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (swapsIn && isFocusLost()) headingRef.current?.focus();
  }, [swapsIn]);

  return (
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
