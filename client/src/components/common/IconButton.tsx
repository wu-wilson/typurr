import React from 'react';

import { Icon } from './Icon';

import type { IconName } from './Icon';

interface IconButtonProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  icon: IconName;
  label: string;
  bar?: boolean;
}

export const IconButton: React.FC<IconButtonProps> = ({ icon, label, bar = false, className = '', ...rest }) => (
  <button
    type="button"
    aria-label={label}
    className={`tap relative inline-flex h-11 w-11 flex-none items-center justify-center rounded md:h-8 md:w-8 ${bar ? 'text-rail-ink' : 'text-ink-3 hover:bg-wash hover:text-ink'} ${className}`}
    {...rest}
  >
    <Icon name={icon} />
  </button>
);
