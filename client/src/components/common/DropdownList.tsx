import React, { useEffect, useId, useRef, useState } from 'react';

import { Icon } from './Icon';

/** One choice in a dropdown. */
interface DropdownOption {
  value: string;
  /** Its words. A figure that leads them, like the 30 in 30 seconds, is set in Chivo Mono like every figure. */
  label: string;
  /** A quiet note after the choice, like how many tests a range holds. */
  detail?: string;
}

/** A label's leading figure and the words after it. */
const LEADING_FIGURE = /^(\d+)(.*)$/;

/** A group of choices, named like Time or Words, or a plain list with no name. */
export interface DropdownGroup {
  label?: string;
  options: DropdownOption[];
}

interface DropdownListProps {
  groups: DropdownGroup[];
  value: string;
  onPick: (value: string) => void;
  /** Names the list for screen readers. */
  label: string;
}

/**
 * A dropdown's list, worked by the arrow keys, Enter or space, a click or a tap.
 * @param props - The groups of choices, the current one, the pick handler and the list's name
 * @returns The list, which takes focus as it opens, with the chosen row on the tint and the active one on the wash
 */
export const DropdownList: React.FC<DropdownListProps> = ({ groups, value, onPick, label }) => {
  const id = useId();
  const listRef = useRef<HTMLDivElement>(null);
  const options = groups.flatMap((group) => group.options);
  const [active, setActive] = useState(() => Math.max(0, options.findIndex((option) => option.value === value)));

  /**
   * Brings an option into view, in the page or the sheet, since the list keeps focus while the keys move through it.
   * @param index - The option's place in the whole list
   */
  const reveal = (index: number): void => listRef.current?.querySelectorAll('[role="option"]')[index]?.scrollIntoView({ block: 'nearest' });

  // Focus moves the page no further than the option the keys start on.
  useEffect(() => {
    listRef.current?.focus({ preventScroll: true });
    reveal(active);
  }, []);

  const handleKeyDown = (event: React.KeyboardEvent): void => {
    const moves: Record<string, number> = { ArrowDown: active + 1, ArrowUp: active - 1, Home: 0, End: options.length - 1 };
    if (event.key in moves) {
      event.preventDefault();
      const next = Math.min(options.length - 1, Math.max(0, moves[event.key]));
      setActive(next);
      reveal(next);
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onPick(options[active].value);
    }
  };

  return (
    <div
      ref={listRef}
      role="listbox"
      aria-label={label}
      tabIndex={0}
      aria-activedescendant={`${id}-${active}`}
      onKeyDown={handleKeyDown}
      className="flex flex-col focus:no-ring"
    >
      {groups.map((group, groupIndex) => (
        <div key={group.label ?? groupIndex} role={group.label ? 'group' : undefined} aria-labelledby={group.label ? `${id}-group-${groupIndex}` : undefined}>
          {group.label && (
            <div id={`${id}-group-${groupIndex}`} className="px-2.5 pb-1 pt-1.5 text-[11.5px] leading-4 text-ink-4 max-md:text-[13px]">
              {group.label}
            </div>
          )}
          {group.options.map((option) => {
            const index = options.indexOf(option);
            const picked = option.value === value;
            const [, figure = '', words = option.label] = LEADING_FIGURE.exec(option.label) ?? [];
            return (
              <div
                key={option.value}
                id={`${id}-${index}`}
                role="option"
                aria-selected={picked}
                aria-label={option.detail ? `${option.label}, ${option.detail}` : undefined}
                onClick={() => onPick(option.value)}
                onPointerMove={() => setActive(index)}
                className={`flex min-h-8 cursor-pointer items-center gap-2 rounded-sm px-2.5 text-small max-md:min-h-12 max-md:text-[15px] md:pointer-coarse:min-h-11 ${picked ? 'bg-tint text-acc-t' : index === active ? 'bg-wash text-ink' : 'text-ink-2'}`}
              >
                <span>
                  {figure && <span className="font-mono">{figure}</span>}
                  {words}
                </span>
                {option.detail && <span className="text-ink-3">{option.detail}</span>}
                <span className="flex-1" />
                {picked && <Icon name="check" size={13} />}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
};
