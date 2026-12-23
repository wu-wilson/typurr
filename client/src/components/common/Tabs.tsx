import React from 'react';

/** One text tab, with its count. */
interface TabOption<T extends string> {
  value: T;
  label: string;
  count: number;
}

interface TabsProps<T extends string> {
  options: TabOption<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Names the group for screen readers, like Show. */
  label: string;
}

/**
 * Quiet text tabs that filter what's below, like All 50, Out 3 and Locked 43, with only the current one in ink.
 * @param props - The tabs, the current one, the change handler and the group's name
 * @returns The tabs
 */
export const Tabs = <T extends string>({ options, value, onChange, label }: TabsProps<T>): React.ReactElement => (
  <div role="group" aria-label={label} className="flex flex-none flex-wrap items-center gap-x-[22px]">
    {options.map((option) => {
      const on = option.value === value;
      return (
        <button
          key={option.value}
          type="button"
          aria-pressed={on}
          onClick={() => onChange(option.value)}
          className={`tap relative flex items-baseline gap-1.5 whitespace-nowrap text-ui font-medium max-md:min-h-11 max-md:items-center ${on ? 'text-ink' : 'text-ink-3 hover:text-ink'}`}
        >
          {option.label}
          <span className={`font-mono text-label font-normal ${on ? 'text-ink-3' : 'text-ink-4'}`}>{option.count}</span>
        </button>
      );
    })}
  </div>
);
