import React from 'react';

import { Icon } from './Icon';

interface TickBoxProps {
  checked: boolean;
  small?: boolean;
  className?: string;
}

export const TickBox: React.FC<TickBoxProps> = ({ checked, small = false, className = '' }) => (
  <span
    aria-hidden="true"
    className={`grid h-3.5 w-3.5 flex-none place-items-center rounded-xs text-white ${small ? '' : 'max-md:h-[18px] max-md:w-[18px]'} ${checked ? 'bg-acc-t' : 'bg-surface shadow-strong'} ${className}`}
  >
    {checked && <Icon name="check" size={11} stroke={2} />}
  </span>
);

interface CheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  children: React.ReactNode;
  className?: string;
}

export const Checkbox: React.FC<CheckboxProps> = ({ checked, onChange, children, className = '' }) => (
  <label
    className={`tap relative inline-flex h-8 flex-none cursor-pointer items-center gap-2 text-ui max-md:min-h-11 max-md:text-[15px] ${checked ? 'text-ink' : 'text-ink-2'} ${className}`}
  >
    <input
      type="checkbox"
      checked={checked}
      onChange={(event) => onChange(event.target.checked)}
      className="peer sr-only"
    />
    <TickBox checked={checked} className="peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-acc" />
    {children}
  </label>
);
