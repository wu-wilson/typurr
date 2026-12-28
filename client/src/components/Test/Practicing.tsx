import React, { memo } from 'react';

import { CapsLockNote } from './CapsLockNote';
import { EndPractice } from './EndPractice';
import { Shelf, ShelfMessage } from './Shelf';
import { PRACTICE_LINE } from '../Results/kibble';

import { useCapsLock } from '../../hooks/useCapsLock';

interface PracticingProps {
  letters: readonly string[];
}

const PracticingView: React.FC<PracticingProps> = ({ letters }) => {
  const capsLock = useCapsLock();
  const title = (
    <span className="flex items-center gap-2.5 max-md:justify-center">
      Practicing
      <span className="flex gap-1">
        {letters.map((letter) => (
          <b key={letter} className="flex min-h-[22px] w-6 items-center justify-center rounded-xs bg-tint font-mono text-small font-normal text-acc-t">
            {letter}
          </b>
        ))}
      </span>
    </span>
  );

  return (
    <Shelf note={capsLock && <CapsLockNote />}>
      <ShelfMessage title={title}>
        {PRACTICE_LINE} <EndPractice />
      </ShelfMessage>
    </Shelf>
  );
};

export const Practicing = memo(PracticingView);
