import React from 'react';

import { Icon } from './Icon';

interface CheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** The label beside the box. The whole row is the hit area. */
  children: React.ReactNode;
  className?: string;
}

/**
 * A checkbox and its label, in a row that's all hit area.
 * @param props - Whether it's checked, the change handler, the label and classes
 * @returns The checkbox, its box filled in the accent text color with a white tick once checked
 */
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
    <span
      aria-hidden="true"
      className={`grid h-3.5 w-3.5 flex-none place-items-center rounded-xs text-white peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-acc max-md:h-[18px] max-md:w-[18px] ${checked ? 'bg-acc-t' : 'bg-surface shadow-strong'}`}
    >
      {checked && <Icon name="check" size={11} stroke={2} />}
    </span>
    {children}
  </label>
);
