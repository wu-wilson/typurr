import React from 'react';

import { AccountSlot } from './AccountSlot';
import { Brand } from './Brand';
import { IconButton } from './IconButton';

import type { TopBarProps } from './TopBar';

/**
 * A phone's top bar, 52px on the look's tint.
 * @param props - The bar's kind, the title, and where Back goes
 * @returns The logo, or the title as the page's h1 after any Back, then kibble and the profile cat, or Sign in
 */
export const PhoneBar: React.FC<TopBarProps> = ({ kind, title, onBack }) => {
  const heading = <h1 className="min-w-0 truncate text-[18px] font-medium tracking-[-0.02em]">{title}</h1>;

  return (
    <div className="flex h-pbar items-center gap-2.5 pl-[max(14px,env(safe-area-inset-left))] pr-[max(14px,env(safe-area-inset-right))]">
      {kind === 'back' && <IconButton icon="back" label="Back" onClick={onBack} bar className="-ml-3.5 -mr-2" />}
      {kind === 'brand' ? <Brand /> : heading}
      <AccountSlot compact />
    </div>
  );
};
