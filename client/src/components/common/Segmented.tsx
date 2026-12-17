import React from 'react';

/** One choice in a segmented control. */
interface SegmentOption<T extends string> {
  value: T;
  label: string;
  /** Its name for screen readers, where the label shows less, like 30 seconds for 30. */
  name?: string;
}

interface SegmentedProps<T extends string> {
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Names the group for screen readers, like Mode or Caret. */
  label: string;
  /** The chosen segment: `accent` on the tint, for the test and the filters, or `plain` raised white, for Settings. */
  tone?: 'accent' | 'plain';
  /** Sets the choices in Chivo Mono, for lengths like 15, 30 and 60. */
  mono?: boolean;
  /** 40px segments in 15px type, as in a phone's sheet, instead of 28px in 13px. */
  large?: boolean;
}

/**
 * A segmented control: choices on a quiet track, one chosen. On a phone or a touch screen each takes a 44px tap.
 * @param props - The choices, the current one, the change handler, the group's name, the chosen tone and the sizing
 * @returns The segmented control
 */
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
            className={`tap relative inline-flex items-center justify-center whitespace-nowrap rounded-sm leading-none max-md:min-w-11 ${large ? 'h-10 px-4 text-[15px]' : `h-7 text-small ${mono ? 'px-[11px]' : 'px-3'}`} ${mono ? 'font-mono' : ''} ${on ? chosen : 'text-ink-3 hover:text-ink'}`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
};
