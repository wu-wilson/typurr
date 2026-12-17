import React, { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { useShallow } from 'zustand/react/shallow';

import { DeleteForm } from './DeleteForm';
import { Button } from '../common/Button';
import { Confirm } from '../common/Confirm';
import { LiveRegion } from '../common/LiveRegion';
import { Message } from '../common/Message';
import { counted } from '../Notices/copy';
import { SettingRow } from '../Settings/SettingRow';

import { usePlayer } from '../../store/player';

import { isFocusLost } from '../../lib/focus';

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
  const list = parts.length === 1 ? parts[0] : `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}`;
  return `This deletes ${whose} ${list}, for good. There's no undo, and we can't bring them back.`;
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
  // Once a delete has failed, the confirm says first that nothing changed, and keeps Try again in place of the field,
  // resting while it tries, until it folds away.
  const [failedBefore, setFailedBefore] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const copy = useDeleteCopy();
  const failed = phase === 'failed';
  const working = phase === 'working';
  if (failed && !failedBefore) setFailedBefore(true);

  // The first failed delete takes the field away, so focus moves to the confirm, which now says nothing changed. A
  // retry that fails again leaves focus on Try again, which stayed in its place.
  useEffect(() => {
    if (failed && isFocusLost()) boxRef.current?.querySelector<HTMLElement>('[role="group"]')?.focus();
  }, [failed]);

  // Keep my account folds the box back into its row, and focus goes to the row's button. A delete already on its way
  // can't be called back, so Keep and Esc wait for its answer rather than promise what may not hold.
  const handleKeep = (): void => {
    if (working) return;
    flushSync(() => {
      setOpen(false);
      setFailedBefore(false);
      onReset();
    });
    buttonRef.current?.focus();
  };

  // A delete still on its way when the page opens again shows in its confirm.
  if (!open && phase === 'idle') {
    return (
      <SettingRow title="Delete my account" help="Everything in your account, for good.">
        <Button ref={buttonRef} variant="danger" size="sm" onClick={() => setOpen(true)}>
          Delete my account
        </Button>
      </SettingRow>
    );
  }
  return (
    <div ref={boxRef} className="mt-2">
      <Confirm
        title="Delete my account"
        onCancel={handleKeep}
        actions={
          failedBefore ? (
            <div className="mt-1.5 flex flex-wrap items-center gap-3.5">
              {/* It rests through aria-disabled, so focus stays on it while it tries. */}
              <Button variant="danger" size="sm" aria-disabled={working} onClick={working ? undefined : onDelete}>
                {working ? 'Deleting' : 'Try again'}
              </Button>
              <button type="button" onClick={handleKeep} className="lnk tap relative text-ui">
                Keep my account
              </button>
            </div>
          ) : (
            <DeleteForm working={working} onDelete={onDelete} onKeep={handleKeep} />
          )
        }
      >
        <LiveRegion>
          {failed && (
            <Message title="Your account wasn't deleted.">
              Nothing changed, everything's still here. Try again in a moment.
            </Message>
          )}
        </LiveRegion>
        {!failed && copy}
      </Confirm>
    </div>
  );
};
