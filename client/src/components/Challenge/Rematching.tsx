import React, { memo } from 'react';

import { FriendName } from './FriendName';
import { CapsLockNote } from '../Test/CapsLockNote';
import { Shelf, ShelfMessage } from '../Test/Shelf';

import { useCapsLock } from '../../hooks/useCapsLock';
import { useTestOptions } from '../../store/test';

interface RematchingProps {
  name: string | null;
}

const RematchingView: React.FC<RematchingProps> = ({ name }) => {
  const capsLock = useCapsLock();
  const endRematch = useTestOptions((state) => state.endRematch);
  const title = (
    <>
      Rematch with <FriendName name={name} midSentence />.
    </>
  );
  const theirTurn = name === null ? "it's their turn" : <>it's <FriendName name={name} />'s turn</>;

  return (
    <Shelf note={capsLock && <CapsLockNote />}>
      <ShelfMessage title={title}>
        You go first, then {theirTurn}.{' '}
        <button type="button" onClick={endRematch} className="lnk tap relative">
          Not now
        </button>
      </ShelfMessage>
    </Shelf>
  );
};

export const Rematching = memo(RematchingView);
