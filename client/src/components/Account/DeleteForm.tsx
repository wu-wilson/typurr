import React, { useId, useState } from 'react';

import { Button } from '../common/Button';

const CONFIRM_WORD = 'delete';

interface DeleteFormProps {
  working: boolean;
  onDelete: () => void;
  keep: React.ReactNode;
}

export const DeleteForm: React.FC<DeleteFormProps> = ({ working, onDelete, keep }) => {
  const id = useId();
  const [typed, setTyped] = useState('');
  const armed = typed.trim().toLowerCase() === CONFIRM_WORD;
  const ready = armed && !working;

  const handleSubmit = (event: React.FormEvent): void => {
    event.preventDefault();
    if (ready) onDelete();
  };

  return (
    <form onSubmit={handleSubmit} className="mt-1.5 flex flex-col">
      <label htmlFor={id} className="text-label font-medium text-ink-3">
        Type {CONFIRM_WORD} to confirm
      </label>
      <input
        id={id}
        value={typed}
        onChange={(event) => setTyped(event.target.value)}
        autoComplete="off"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        className="field-ring mt-1.5 h-11 w-full rounded bg-surface px-3 font-mono text-body text-ink shadow-strong pointer-coarse:text-[16px] md:h-[38px] md:w-[280px] md:pointer-coarse:h-11"
      />
      <div className="mt-3.5 flex flex-wrap items-center gap-3.5">
        <Button type="submit" variant="dangerFilled" disabled={!armed} aria-disabled={working}>
          {working ? 'Deleting' : 'Delete everything'}
        </Button>
        {keep}
      </div>
    </form>
  );
};
