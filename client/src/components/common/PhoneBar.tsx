import React from 'react';

import { AccountSlot } from './AccountSlot';
import { Brand } from './Brand';
import { IconButton } from './IconButton';

export type PhoneBarKind = 'brand' | 'title' | 'back';

interface PhoneBarProps {
  kind: PhoneBarKind;
  title: string | null;
  onBack?: () => void;
}

export const PhoneBar: React.FC<PhoneBarProps> = ({ kind, title, onBack }) => {
  const heading = <h1 className="min-w-0 truncate text-[18px] font-medium tracking-[-0.02em]">{title}</h1>;

  return (
    <div className="flex h-pbar items-center gap-2.5 pl-[max(14px,env(safe-area-inset-left))] pr-[max(14px,env(safe-area-inset-right))]">
      {kind === 'back' && <IconButton icon="back" label="Back" onClick={onBack} bar className="-ml-3.5 -mr-2 focus-visible:-outline-offset-4" />}
      {kind === 'brand' ? <Brand /> : heading}
      <AccountSlot compact />
    </div>
  );
};
