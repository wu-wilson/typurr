import React from 'react';

import { AccountSlot } from './AccountSlot';
import { Brand } from './Brand';
import { NavLinks } from './NavLinks';

/**
 * Desktop's header contents in the column, the same on every page.
 * @returns The logo, the four places, and at the right kibble and the profile cat, or Sign in for a guest
 */
export const DesktopBar: React.FC = () => (
  <div className="mx-auto flex h-header w-col items-center gap-9">
    <Brand />
    <NavLinks />
    <AccountSlot />
  </div>
);
