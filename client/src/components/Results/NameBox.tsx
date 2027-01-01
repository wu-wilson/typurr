import React, { useId, useLayoutEffect, useRef } from 'react';
import { flushSync } from 'react-dom';

import { FriendName } from '../Challenge/FriendName';

import { useEscape } from '../../hooks/useEscape';
import { useSecondPress } from '../../hooks/useSecondPress';

import { caretToEnd, isInputMethodKey } from '../../lib/focus';
import { shownName } from '../../lib/format';

import type { NameEditor } from '../../hooks/useNameEditor';

const MAX_LENGTH = 24;

const NAME = 'min-w-0 flex-1 py-2 text-left text-body text-ink pointer-coarse:text-[16px]';

interface NameBoxProps {
  editor: NameEditor;
  openerRef?: React.RefObject<HTMLButtonElement | null>;
  className?: string;
}

export const NameBox: React.FC<NameBoxProps> = ({ editor, openerRef, className = '' }) => {
  const id = useId();
  const fieldRef = useRef<HTMLInputElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const { name, draft, refused, edit, type, keep, drop } = editor;
  const editing = draft !== null;
  const countedTwice = draft === null ? 0 : draft.length - Array.from(draft).length;
  const opener = openerRef ?? buttonRef;
  const isSecondPress = useSecondPress(editing);

  useLayoutEffect(() => {
    const field = fieldRef.current;
    if (!field) return;
    if (!refused) {
      field.setSelectionRange(0, field.value.length, 'backward');
      field.focus();
    } else if (document.activeElement === opener.current) {
      field.focus();
      caretToEnd(field);
    }
  }, [editing]);

  const close = (how: () => void): void => {
    flushSync(how);
    opener.current?.focus({ preventScroll: true });
  };
  useEscape(() => close(drop), editing);

  const handlePress = (event: React.MouseEvent): void => {
    if (isSecondPress(event)) return;
    if (editing) close(keep);
    else flushSync(edit);
  };
  const handleKeyDown = (event: React.KeyboardEvent): void => {
    if (event.key !== 'Enter' || isInputMethodKey(event.nativeEvent)) return;
    event.preventDefault();
    close(keep);
  };

  return (
    <div className={`field-ring flex min-h-11 items-center gap-2 rounded bg-surface px-3 shadow-strong md:min-h-[38px] md:pointer-coarse:min-h-11 ${className}`}>
      <label htmlFor={id} className="flex-none text-small text-ink-3">
        From
      </label>
      {editing ? (
        <input
          ref={fieldRef}
          id={id}
          dir="auto"
          value={draft}
          maxLength={MAX_LENGTH + countedTwice}
          onChange={(event) => type(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={shownName(null)}
          aria-invalid={refused}
          autoComplete="off"
          autoCapitalize="words"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="done"
          className={`${NAME} placeholder:text-ink-3 focus:no-ring`}
        />
      ) : (
        <span onClick={handlePress} className={`${NAME} cursor-text`}>
          <FriendName name={name} className="block truncate" />
        </span>
      )}
      <button
        ref={buttonRef}
        type="button"
        aria-label={editing ? 'Save name' : 'Change name'}
        onMouseDown={(event) => event.preventDefault()}
        onClick={handlePress}
        className="lnk tap relative flex-none text-small"
      >
        {editing ? 'Save' : 'Change'}
      </button>
    </div>
  );
};
