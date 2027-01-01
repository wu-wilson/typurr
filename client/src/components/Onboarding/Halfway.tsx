import React from 'react';

import { BoxRow } from '../common/BoxRow';
import { Button } from '../common/Button';
import { CapsLockNote } from '../Test/CapsLockNote';
import { Shelf, ShelfMessage } from '../Test/Shelf';

import { useCapsLock } from '../../hooks/useCapsLock';
import { useOnboarding } from '../../hooks/useOnboarding';
import { usePlayer } from '../../store/player';

import { startersOf } from '../../lib/account';
import { focusMain, isFocusLost } from '../../lib/focus';
import { listed } from '../../lib/format';

import { catName } from '../../constants/cats';

export const Halfway: React.FC = () => {
  const cats = usePlayer((state) => state.cats);
  const met = startersOf(cats);
  const left = usePlayer((state) => state.startersLeft);
  const reveal = useOnboarding((state) => state.reveal);
  const wait = useOnboarding((state) => state.wait);
  const capsLock = useCapsLock();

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
        {listed(met.map(catName))} kept them company.
      </ShelfMessage>
    </Shelf>
  );
};
