import React, { useEffect, useId, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { useShallow } from 'zustand/react/shallow';

import { DeleteForm } from './DeleteForm';
import { Button } from '../common/Button';
import { LiveRegion } from '../common/LiveRegion';
import { Message } from '../common/Message';
import { SettingRow } from '../Settings/SettingRow';

import { useEscape } from '../../hooks/useEscape';
import { usePlayer } from '../../store/player';

import { isFocusLost } from '../../lib/focus';
import { counted, listed } from '../../lib/format';

import type { DeletePhase } from '../../hooks/useDeleteAccount';

/**
 * Says what deleting takes, in numbers, naming only what there is.
 * @returns The sentence, like This deletes Sam's 3 cats, 40 kibble, 12 tests and every best, for good
 */
function useDeleteCopy(): string {
  const { name, cats, kibble, tests } = usePlayer(
    useShallow((state) => ({ name: state.name, cats: state.cats.length, kibble: state.kibble, tests: state.testCount })),
  );
  const parts = [cats > 0 ? counted(cats, 'cat') : '', kibble > 0 ? `${kibble} kibble` : '', tests > 0 ? counted(tests, 'test') : ''].filter(Boolean);
  if (tests > 0) parts.push('every best');
  const whose = name ? `${name}'s` : 'your';
  if (parts.length === 0) return `This deletes ${whose} account for good. There's no undo.`;
  return `This deletes ${whose} ${listed(parts)}, for good. There's no undo, and we can't bring them back.`;
}

interface DeleteAccountProps {
  phase: DeletePhase;
  onDelete: () => void;
  onReset: () => void;
}

/**
 * Delete my account, under Leaving: a row whose small red button opens the delete box in its place.
 * @param props - The delete's phase, the delete and the way back
 * @returns The row, or the box, which names what goes in numbers and asks for delete typed
 */
export const DeleteAccount: React.FC<DeleteAccountProps> = ({ phase, onDelete, onReset }) => {
  const [open, setOpen] = useState(false);
  // Once a delete has failed, the box says first that nothing changed, and keeps Try again in place of the field,
  // resting while it tries, until it folds away.
  const [failedBefore, setFailedBefore] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const copy = useDeleteCopy();
  const copyId = useId();
  const failed = phase === 'failed';
  const working = phase === 'working';
  // A delete still on its way when the page opens again shows in its box.
  const boxed = open || phase !== 'idle';
  if (failed && !failedBefore) setFailedBefore(true);

  // The box takes focus as it opens, and what goes is its description, so a screen reader says it with the box's name.
  useEffect(() => {
    if (boxed) boxRef.current?.focus();
  }, [boxed]);

  // The first failed delete takes the field away, so focus moves to the box, which now says nothing changed. A retry
  // that fails again leaves focus on Try again, which stayed in its place.
  useEffect(() => {
    if (failed && isFocusLost()) boxRef.current?.focus();
  }, [failed]);

  // Keep my account folds the box back into its row, and focus goes to the row's button. A delete already on its way
  // can't be called back, so Keep rests and Esc waits for its answer rather than promise what may not hold.
  const handleKeep = (): void => {
    if (working) return;
    flushSync(() => {
      setOpen(false);
      setFailedBefore(false);
      onReset();
    });
    buttonRef.current?.focus();
  };

  useEscape(handleKeep, boxed);

  if (!boxed) {
    return (
      <SettingRow title="Delete my account" help="Everything in your account, for good.">
        <Button ref={buttonRef} variant="danger" size="sm" onClick={() => setOpen(true)}>
          Delete my account
        </Button>
      </SettingRow>
    );
  }
  const keep = (
    <button type="button" aria-disabled={working} onClick={handleKeep} className={`tap relative text-ui ${working ? 'font-medium text-ink-3' : 'lnk'}`}>
      Keep my account
    </button>
  );
  return (
    <div
      ref={boxRef}
      role="group"
      aria-label="Delete my account"
      aria-describedby={copyId}
      tabIndex={-1}
      className="mt-2 flex flex-col gap-2 rounded bg-err-box px-5 py-[18px] shadow-[inset_0_0_0_1px_var(--err-box-line)] focus:no-ring"
    >
      <p className="text-body font-medium text-err">Delete my account</p>
      {/* What goes names the account, and a name can be one long word, which wraps anywhere rather than running past the
          box. */}
      <div className="text-ui text-ink-2 wrap-anywhere">
        <LiveRegion>
          {failed && (
            <Message title="Your account wasn't deleted.">
              Nothing changed, everything's still here. Try again in a moment.
            </Message>
          )}
        </LiveRegion>
        {!failed && <p id={copyId} className="text-pretty">{copy}</p>}
      </div>
      {failedBefore ? (
        <div className="mt-1.5 flex flex-wrap items-center gap-3.5">
          {/* It rests through aria-disabled, so focus stays on it while it tries. */}
          <Button variant="danger" size="sm" aria-disabled={working} onClick={working ? undefined : onDelete}>
            {working ? 'Deleting' : 'Try again'}
          </Button>
          {keep}
        </div>
      ) : (
        <DeleteForm working={working} onDelete={onDelete} keep={keep} />
      )}
    </div>
  );
};
