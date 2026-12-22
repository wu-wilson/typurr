import React, { useId, useState } from 'react';

import { Button } from '../common/Button';

/** The word that arms the red button. */
const WORD = 'delete';

interface DeleteFormProps {
  /** The delete is on its way, so the red button rests and says so. */
  working: boolean;
  onDelete: () => void;
  /** Keep my account, which folds the confirm away. */
  onKeep: () => void;
}

/**
 * The typed word that arms deleting the account, then Delete everything and Keep my account.
 * @param props - Whether the delete is on its way, the delete, and the way out
 * @returns The field and the buttons, where Delete everything rests until delete is typed, then fills red and Enter in
 *   the field presses it
 */
export const DeleteForm: React.FC<DeleteFormProps> = ({ working, onDelete, onKeep }) => {
  const id = useId();
  const [typed, setTyped] = useState('');
  const armed = typed.trim().toLowerCase() === WORD;
  const ready = armed && !working;

  const handleSubmit = (event: React.FormEvent): void => {
    event.preventDefault();
    if (ready) onDelete();
  };

  return (
    <form onSubmit={handleSubmit} className="mt-1.5 flex flex-col">
      <label htmlFor={id} className="text-label font-medium text-ink-3">
        Type {WORD} to confirm
      </label>
      <input
        id={id}
        value={typed}
        onChange={(event) => setTyped(event.target.value)}
        autoComplete="off"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        className="field-ring mt-1.5 h-11 w-full rounded bg-surface px-3 font-mono text-body text-ink shadow-strong md:h-[38px] md:w-[280px] md:pointer-coarse:h-11"
      />
      <div className="mt-3.5 flex flex-wrap items-center gap-3.5">
        {/* Once armed it rests through aria-disabled while the delete is on its way, so focus stays on it. */}
        <Button type="submit" variant="dangerFilled" disabled={!armed} aria-disabled={working}>
          {working ? 'Deleting' : 'Delete everything'}
        </Button>
        <button type="button" onClick={onKeep} className="lnk tap relative text-ui">
          Keep my account
        </button>
      </div>
    </form>
  );
};
