import React from 'react';

import { Icon } from './Icon';

import { isInputMethodKey } from '../../lib/focus';

interface SearchFieldProps {
  value: string;
  onChange: (value: string) => void;
  /** Shown while empty, like Search your cats. Also its spoken name. */
  placeholder: string;
}

/**
 * A search field drawn as a line: the search icon and the words over a bottom border that turns ink while focused.
 * @param props - The text, the change handler and the placeholder
 * @returns The field, 240 by 30 from desktop up, full width on a phone, and 44px tall there and on any touch screen
 */
export const SearchField: React.FC<SearchFieldProps> = ({ value, onChange, placeholder }) => {
  // Esc clears a search first, and only an empty field lets Esc go on to close or open what's next. Mid composition, Esc
  // belongs to the input method, so the browser's own clearing of a search field is stopped too.
  const handleKeyDown = (event: React.KeyboardEvent): void => {
    if (event.key !== 'Escape' || !value) return;
    event.preventDefault();
    if (!isInputMethodKey(event.nativeEvent)) onChange('');
  };

  return (
    <label className="flex w-full cursor-text items-center gap-2 border-b border-line-strong text-ink-3 focus-within:border-ink md:w-60">
      <Icon name="search" size={13} />
      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        aria-label={placeholder}
        autoComplete="off"
        spellCheck={false}
        // Without the browser's own clear button, which no look colors and a finger can barely hit. Esc clears it.
        className="h-[43px] min-w-0 flex-1 text-ui text-ink placeholder:text-ink-3 focus:no-ring [&::-webkit-search-cancel-button]:hidden md:h-[29px] md:pointer-coarse:h-[43px]"
      />
    </label>
  );
};
