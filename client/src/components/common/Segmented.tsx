import React from 'react';

interface SegmentOption<T extends string> {
  value: T;
  label: string;
  name?: string;
}

interface SegmentedProps<T extends string> {
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  label: string;
  tone?: 'accent' | 'plain';
  mono?: boolean;
  large?: boolean;
}

export const Segmented = <T extends string>({ options, value, onChange, label, tone = 'accent', mono = false, large = false }: SegmentedProps<T>): React.ReactElement => {
  const chosen = tone === 'accent' ? 'bg-tint font-medium text-acc-t shadow-tint' : 'bg-surface font-medium text-ink shadow-raised';

  return (
    <div role="group" aria-label={label} className="inline-flex flex-none gap-0.5 rounded bg-wash-2 p-0.5">
      {options.map((option) => {
        const on = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={on}
            aria-label={option.name}
            onClick={() => onChange(option.value)}
            className={`tap relative inline-flex items-center justify-center whitespace-nowrap rounded-sm leading-none max-md:min-w-11 pointer-coarse:min-w-11 ${large ? 'h-10 px-4 text-[15px]' : `h-7 text-small ${mono ? 'px-[11px]' : 'px-3'}`} ${mono ? 'font-mono' : ''} ${on ? chosen : 'text-ink-3 hover:text-ink'}`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
};
