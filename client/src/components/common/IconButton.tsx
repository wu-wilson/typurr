import React from 'react';

import { Icon } from './Icon';

import type { IconName } from './Icon';

interface IconButtonProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  icon: IconName;
  /** What it does, read aloud, since only the icon shows. */
  label: string;
  /** In a top bar: the bar's ink, with no fill under the pointer. */
  bar?: boolean;
}

/**
 * A square button showing one 16px icon, like restart or close.
 * @param props - The icon, its spoken label, whether it's in a top bar, then any button attributes
 * @returns The icon button, 32px from desktop up and 44px on a phone, with a 44px tap on a touch screen
 */
export const IconButton: React.FC<IconButtonProps> = ({ icon, label, bar = false, className = '', type = 'button', ...rest }) => (
  <button
    type={type}
    aria-label={label}
    className={`tap relative inline-flex h-11 w-11 flex-none items-center justify-center rounded md:h-8 md:w-8 ${bar ? 'text-rail-ink' : 'text-ink-3 hover:bg-wash hover:text-ink'} ${className}`}
    {...rest}
  >
    <Icon name={icon} />
  </button>
);
