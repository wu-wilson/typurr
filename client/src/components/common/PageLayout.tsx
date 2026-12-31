import React, { useLayoutEffect } from 'react';

import { DesktopBar } from './DesktopBar';
import { PhoneBar } from './PhoneBar';
import { TabBar } from './TabBar';
import { Notices } from '../Notices/Notices';

import { useBarFocus } from '../../hooks/useBarFocus';
import { useBreakpoint } from '../../hooks/useBreakpoint';
import { useScreenName } from '../../hooks/useScreenName';

import type { PhoneBarKind } from './PhoneBar';

const QUIET = 'opacity-[0.24] hover:opacity-100 focus-within:opacity-100';

interface PageLayoutProps {
  title: string | null;
  phoneBar?: PhoneBarKind;
  onBack?: () => void;
  children: React.ReactNode;
  className?: string;
  showNotices?: boolean;
  quiet?: boolean;
  view?: string;
}

export const PageLayout: React.FC<PageLayoutProps> = ({ title, phoneBar = 'title', onBack, children, className = '', showNotices = false, quiet = false, view }) => {
  useScreenName(title);
  const phone = useBreakpoint() === 'phone';
  const barRef = useBarFocus(phone);

  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [view]);

  return (
    <div className="flex min-h-dvh flex-col border-t border-transparent pt-[calc(var(--pbar-h)+env(safe-area-inset-top))] max-md:pb-[calc(var(--tabbar-h)+env(safe-area-inset-bottom))] md:pt-[calc(var(--header-h)+env(safe-area-inset-top))]">
      <header
        key={phone ? 'phone' : 'desktop'}
        ref={barRef}
        className="fixed inset-x-0 top-0 z-header before:absolute before:inset-0 before:-z-1 before:bg-surface inert:right-(--scrollbar) print:absolute"
      >
        <div className={`fade border-b border-rail-line bg-rail pt-[env(safe-area-inset-top)] text-rail-ink ${quiet ? QUIET : ''}`}>
          {phone ? <PhoneBar kind={phoneBar} title={title} onBack={onBack} /> : <DesktopBar />}
        </div>
      </header>
      <main className={`relative mx-auto flex w-col flex-1 flex-col focus:no-ring ${className}`}>
        {showNotices && <Notices spacing="pb-2 pt-4 md:pt-6" />}
        {children}
      </main>
      {phone && <TabBar ref={barRef} className={quiet ? QUIET : ''} />}
    </div>
  );
};
