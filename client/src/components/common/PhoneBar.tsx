import React from 'react';

import { AccountSlot } from './AccountSlot';
import { Brand } from './Brand';
import { IconButton } from './IconButton';

/** A phone's top bar: the logo (Type and pages like Not found), the page's title (the rest), or back and the title (a cat's page). */
export type PhoneBarKind = 'brand' | 'title' | 'back';

interface PhoneBarProps {
  kind: PhoneBarKind;
  /** The page's name, the bar's h1 unless it shows the logo. */
  title: string | null;
  /** Where the `back` bar goes back to, as a cat's page goes back to the cafe. */
  onBack?: () => void;
}

/**
 * A phone's top bar, 52px on the look's tint.
 * @param props - The bar's kind, the title, and where Back goes
 * @returns The logo, or the title as the page's h1 after any Back, then kibble and the profile cat, or Sign in
 */
export const PhoneBar: React.FC<PhoneBarProps> = ({ kind, title, onBack }) => {
  const heading = <h1 className="min-w-0 truncate text-[18px] font-medium tracking-[-0.02em]">{title}</h1>;

  return (
    <div className="flex h-pbar items-center gap-2.5 pl-[max(14px,env(safe-area-inset-left))] pr-[max(14px,env(safe-area-inset-right))]">
      {/* Its ring draws inside, since it runs to the screen's left edge. */}
      {kind === 'back' && <IconButton icon="back" label="Back" onClick={onBack} bar className="-ml-3.5 -mr-2 focus-visible:-outline-offset-4" />}
      {kind === 'brand' ? <Brand /> : heading}
      <AccountSlot compact />
    </div>
  );
};
