import React, { useEffect, useId, useRef, useState } from 'react';

import { Icon } from './Icon';

interface DropdownOption {
  value: string;
  label: string;
  detail?: string;
}

const LEADING_FIGURE = /^(\d+)(.*)$/;

export interface DropdownGroup {
  label?: string;
  options: DropdownOption[];
}

interface DropdownListProps {
  groups: DropdownGroup[];
  value: string;
  onPick: (value: string) => void;
  label: string;
}

export const DropdownList: React.FC<DropdownListProps> = ({ groups, value, onPick, label }) => {
  const id = useId();
  const listRef = useRef<HTMLDivElement>(null);
  const options = groups.flatMap((group) => group.options);
  const [active, setActive] = useState(() => Math.max(0, options.findIndex((option) => option.value === value)));

  const reveal = (index: number): void => listRef.current?.querySelectorAll('[role="option"]')[index]?.scrollIntoView({ block: 'nearest' });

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
