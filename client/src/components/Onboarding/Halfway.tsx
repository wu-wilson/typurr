import React, { useMemo } from 'react';

import { BoxRow } from './BoxRow';
import { Button } from '../common/Button';
import { CapsLockNote } from '../Test/CapsLockNote';
import { Shelf, ShelfMessage } from '../Test/Shelf';

import { useCapsLock } from '../../hooks/useCapsLock';
import { useOnboarding } from '../../hooks/useOnboarding';
import { usePlayer } from '../../store/player';

import { focusMain, isFocusLost } from '../../lib/focus';

import { CAST_BY_ID } from '../../constants/cats';

/**
 * Joins names the way a sentence does: Miso, or Miso and Soot.
 * @param ids - The cats' ids
 * @returns Their names in a list
 */
function nameList(ids: string[]): string {
  const names = ids.map((id) => CAST_BY_ID.get(id)?.name ?? id);
  return names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : (names[0] ?? '');
}

/**
 * Halfway through the starter boxes, on the words card's shelf: the boxes left, Unlock the next cat and Start typing.
 * @returns The halfway shelf
 */
export const Halfway: React.FC = () => {
  const cats = usePlayer((state) => state.cats);
  const met = useMemo(() => cats.filter((cat) => cat.starterSlot !== null).map((cat) => cat.id), [cats]);
  const left = usePlayer((state) => state.startersLeft);
  const reveal = useOnboarding((state) => state.reveal);
  const wait = useOnboarding((state) => state.wait);
  const capsLock = useCapsLock();

  // The shelf goes with its buttons, so focus on this one, or none at all, moves to the page first, where typing
  // reaches the test. A press mid test leaves focus on the words, so the test runs on.
  const handleStart = (event: React.MouseEvent<HTMLButtonElement>): void => {
    if (event.currentTarget === document.activeElement || isFocusLost()) focusMain();
    wait();
  };

  return (
    <Shelf
      art={<BoxRow count={left} />}
      note={capsLock && <CapsLockNote />}
      actions={
        <>
          <Button size="lg" className="w-full md:w-auto" onClick={reveal}>
            Unlock the next cat
          </Button>
          <Button size="lg" variant="ghost" className="w-full md:w-auto" onClick={handleStart}>
            Start typing
          </Button>
        </>
      }
    >
      <ShelfMessage title={left === 1 ? 'One cat is still waiting' : 'Two cats are still waiting'}>
        {nameList(met)} kept them company.
      </ShelfMessage>
    </Shelf>
  );
};
