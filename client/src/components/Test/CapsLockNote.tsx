import React from 'react';

/**
 * The caps lock note on the shelf, which never blocks typing.
 * @returns The note, for while caps lock is on, inside the shelf's live region, which announces it
 */
export const CapsLockNote: React.FC = () => (
  <span className="flex h-[30px] w-fit items-center rounded bg-wash px-3 text-small text-ink-2">Caps lock is on.</span>
);
