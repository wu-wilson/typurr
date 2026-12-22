import React, { useLayoutEffect } from 'react';

import { DesktopBar } from './DesktopBar';
import { PhoneBar } from './PhoneBar';
import { TabBar } from './TabBar';
import { Notices } from '../Notices/Notices';

import { useBarFocus } from '../../hooks/useBarFocus';
import { useBreakpoint } from '../../hooks/useBreakpoint';
import { useScreenName } from '../../hooks/useScreenName';

import type { PhoneBarKind } from './PhoneBar';

/** How the bars go quiet during a test, and come back under the pointer or with focus inside. */
const QUIET = 'opacity-[0.24] hover:opacity-100 focus-within:opacity-100';

interface PageLayoutProps {
  /** Names the screen aloud and is the h1 of a phone's `title` or `back` bar. Null for Type, named Typurr. */
  title: string | null;
  /** A phone's top bar: `brand` on Type and pages like Not found, `back` on a cat's page and `title` on the rest. */
  phoneBar?: PhoneBarKind;
  /** Where the `back` bar goes back to, as a cat's page goes back to the cafe. */
  onBack?: () => void;
  /** The page, inside the column. Something that runs edge to edge, like the Cafe's room band, takes `.bleed`. */
  children: React.ReactNode;
  /** Classes for `main`, like its padding and gaps. Its bottom padding holds on a phone too, above the tab bar. */
  className?: string;
  /** Whether the page's message sits at the top of `main`. Off for a page that places its own, as Type does, or has none. */
  notices?: boolean;
  /** Quiets the header and a phone's bars to 0.24 in place, as while a test runs, back while pointed at or focused. */
  quiet?: boolean;
}

/**
 * Every screen's frame: the sticky header, `main` and a phone's tab bar.
 * @param props - The title, the phone bar and its way back, the page, `main`'s classes, whether the page's message sits at
 *   its top, and whether it's quiet
 * @returns The page in its frame, the header's tint and hairline edge to edge and its contents and `main` in the column
 */
export const PageLayout: React.FC<PageLayoutProps> = ({ title, phoneBar = 'title', onBack, children, className = '', notices = true, quiet = false }) => {
  useScreenName(title);
  const phone = useBreakpoint() === 'phone';
  const barRef = useBarFocus(phone);

  // A screen can take another's place with no route change, as when a session ends or an account is deleted, so each
  // opens at its top before paint, wherever the last one was scrolled.
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  return (
    // A phone's frame keeps the fixed tab bar's height clear, so `main`'s own bottom padding still shows above it.
    <div className="flex min-h-dvh flex-col max-md:pb-[calc(var(--tabbar-h)+env(safe-area-inset-bottom))]">
      {/* Keyed by the layout, so a switch swaps the bar whole and its ref sees focus go with it. */}
      <header
        key={phone ? 'phone' : 'desktop'}
        ref={barRef}
        className={`fade sticky top-0 z-header border-b border-rail-line bg-rail pt-[env(safe-area-inset-top)] text-rail-ink ${quiet ? QUIET : ''}`}
      >
        {phone ? <PhoneBar kind={phoneBar} title={title} onBack={onBack} /> : <DesktopBar />}
      </header>
      <main className={`relative mx-auto flex w-col flex-1 flex-col focus:no-ring ${className}`}>
        {notices && <Notices />}
        {children}
      </main>
      {phone && <TabBar ref={barRef} className={quiet ? QUIET : ''} />}
    </div>
  );
};
