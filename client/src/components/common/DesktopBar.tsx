import React from 'react';

import { AccountSlot } from './AccountSlot';
import { Brand } from './Brand';
import { NavLinks } from './NavLinks';

export const DesktopBar: React.FC = () => (
  <div className="mx-auto flex h-header w-col items-center">
    <Brand />
    <NavLinks />
    <AccountSlot />
  </div>
);
