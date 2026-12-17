import React from 'react';

import { DesktopBar } from './DesktopBar';
import { PhoneBar } from './PhoneBar';

import { useBreakpoint } from '../../hooks/useBreakpoint';

/** A phone's top bar: the logo (Type and pages like Not found), the page's title (the rest), or back and the title (a cat's page). */
export type PhoneBarKind = 'brand' | 'title' | 'back';

/** What a page tells its top bar. */
export interface TopBarProps {
  kind: PhoneBarKind;
  /** The page's name, the h1 in a phone's top bar. */
  title: string | null;
  /** Where a phone's back bar goes back to, as a cat's page goes back to the cafe. */
  onBack?: () => void;
}

/**
 * The top bar for the current width.
 * @param props - What the page tells it
 * @returns The phone's or desktop's top bar
 */
export const TopBar: React.FC<TopBarProps> = (props) => (useBreakpoint() === 'phone' ? <PhoneBar {...props} /> : <DesktopBar />);
