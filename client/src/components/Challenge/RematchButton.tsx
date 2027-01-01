import React from 'react';
import { useNavigate } from 'react-router';

import { ResultAction } from '../Results/ResultAction';

import { usePlayer } from '../../store/player';
import { useTestOptions } from '../../store/test';

import type { DoneChallenge } from '../../types/challenge';

interface RematchButtonProps {
  challenge: DoneChallenge;
  coming?: boolean;
}

export const RematchButton: React.FC<RematchButtonProps> = ({ challenge: { id, kind, them, rematch }, coming = false }) => {
  const sub = usePlayer((state) => state.sub);
  const startRematch = useTestOptions((state) => state.startRematch);
  const navigate = useNavigate();
  if (sub === null) return null;
  if (rematch?.turn === 'them') return <p className="flex items-center text-ink-3 max-md:min-h-11 md:px-3.5 md:text-ui">Rematch sent</p>;

  const handleClick = (): void => {
    if (!rematch) startRematch({ sub, of: id, name: them.name, kind });
    navigate(rematch ? `/c/${rematch.id}` : '/');
  };

  return (
    <ResultAction onClick={handleClick} className={coming ? 'invisible' : ''}>
      Rematch
    </ResultAction>
  );
};
