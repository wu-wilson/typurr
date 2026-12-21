import React, { useEffect, useRef } from 'react';

import { useEscape } from '../../hooks/useEscape';

interface ConfirmProps {
  /** What it does, in the error color, like Delete my account. */
  title: string;
  /** What goes, in numbers, and that it can't come back. */
  children: React.ReactNode;
  /** The field and the destructive button, then the way out. */
  actions: React.ReactNode;
  /** Folds it away, as Esc does. */
  onCancel: () => void;
}

/**
 * The delete box: a destructive confirm in place of its link, on a faint red fill, that takes focus and folds on Esc.
 * @param props - The title, what goes, the actions and the cancel handler
 * @returns The confirm block
 */
export const Confirm: React.FC<ConfirmProps> = ({ title, children, actions, onCancel }) => {
  const blockRef = useRef<HTMLDivElement>(null);
  useEscape(onCancel);

  useEffect(() => {
    blockRef.current?.focus();
  }, []);

  return (
    <div
      ref={blockRef}
      role="group"
      aria-label={title}
      tabIndex={-1}
      className="flex flex-col gap-2 rounded bg-err-box px-5 py-[18px] shadow-[inset_0_0_0_1px_var(--err-box-line)] focus:outline-none"
    >
      <p className="text-body font-medium text-err">{title}</p>
      {/* What goes can name the account, and a name can be one long word, which wraps anywhere rather than running past
          the box. */}
      <div className="text-ui text-ink-2 [overflow-wrap:anywhere]">{children}</div>
      {actions}
    </div>
  );
};
