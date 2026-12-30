import React, { useEffect, useId, useRef, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';

import { DeleteForm } from './DeleteForm';
import { Button } from '../common/Button';
import { LiveRegion } from '../common/LiveRegion';
import { Message } from '../common/Message';
import { SettingRow } from '../Settings/SettingRow';

import { useAfterDelay } from '../../hooks/useAfterDelay';
import { useEscape } from '../../hooks/useEscape';
import { useRetryFocus } from '../../hooks/useRetryFocus';
import { usePlayer } from '../../store/player';

import { isFocusLost } from '../../lib/focus';
import { counted, listed } from '../../lib/format';

import { ANNOUNCE_DELAY_MS, FIREFOX } from '../../constants/config';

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

export const DeleteAccount: React.FC = () => {
  const deletion = usePlayer((state) => state.deletion);
  const unanswered = usePlayer((state) => state.deleteUnanswered);
  const deleteAccount = usePlayer((state) => state.deleteAccount);
  const keepAccount = usePlayer((state) => state.keepAccount);
  const [confirming, setConfirming] = useState(false);
  const [checking, setChecking] = useState(false);
  const [checks, setChecks] = useState(0);
  const readable = useAfterDelay(true, ANNOUNCE_DELAY_MS);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const copy = useDeleteCopy();
  const copyId = useId();
  const boxed = confirming || deletion !== 'none';
  const working = deletion === 'working' || deletion === 'retrying';
  const busy = working || checking;
  const failed = deletion === 'failed';

  const focusBox = (): void => {
    boxRef.current?.focus();
    if (FIREFOX) boxRef.current?.scrollIntoView({ block: 'nearest' });
  };

  useEffect(() => {
    if (boxed) focusBox();
  }, [boxed]);

  useEffect(() => {
    if (failed && isFocusLost()) focusBox();
  }, [failed]);

  const handleKeep = async (): Promise<void> => {
    if (busy) return;
    setConfirming(false);
    setChecking(unanswered);
    await keepAccount();
    setChecking(false);
    setChecks((count) => count + 1);
  };

  const handleDelete = (): void => {
    setConfirming(false);
    void deleteAccount();
  };

  useEscape(handleKeep, boxed);
  useRetryFocus(boxed, buttonRef);

  if (!boxed) {
    return (
      <SettingRow title="Delete my account" help="Everything in your account, for good.">
        <Button ref={buttonRef} variant="danger" size="sm" onClick={() => setConfirming(true)}>
          Delete my account
        </Button>
      </SettingRow>
    );
  }
  const keep = (
    <button type="button" aria-disabled={busy} onClick={handleKeep} className={`tap relative text-ui ${busy ? 'font-medium text-ink-3' : 'lnk'}`}>
      {checking ? 'Checking' : 'Keep my account'}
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
      <div className="text-ui text-ink-2 wrap-anywhere">
        <LiveRegion>
          {failed && unanswered && (
            <Message key={checks} title="We couldn't tell if your account was deleted." className={readable ? '' : 'invisible'}>
              Check your connection and try again.
            </Message>
          )}
          {failed && !unanswered && (
            <Message title="Your account wasn't deleted." className={readable ? '' : 'invisible'}>
              Nothing changed, everything's still here. Try again in a moment.
            </Message>
          )}
        </LiveRegion>
        {!failed && <p id={copyId} className="text-pretty">{copy}</p>}
      </div>
      {failed || deletion === 'retrying' ? (
        <div className="mt-1.5 flex flex-wrap items-center gap-3.5">
          <Button variant="danger" size="sm" aria-disabled={busy} onClick={handleDelete}>
            {working ? 'Deleting' : 'Try again'}
          </Button>
          {keep}
        </div>
      ) : (
        <DeleteForm working={working} onDelete={handleDelete} keep={keep} />
      )}
    </div>
  );
};
