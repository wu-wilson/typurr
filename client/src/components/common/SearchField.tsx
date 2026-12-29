import React from 'react';

import { Icon } from './Icon';

import { isInputMethodKey } from '../../lib/focus';

interface SearchFieldProps {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}

export const SearchField: React.FC<SearchFieldProps> = ({ value, onChange, placeholder }) => {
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
        className="h-[43px] min-w-0 flex-1 text-ui text-ink pointer-coarse:text-[16px] placeholder:text-ink-3 focus:no-ring [&::-webkit-search-cancel-button]:hidden md:h-[29px] md:pointer-coarse:h-[43px]"
      />
    </label>
  );
};
