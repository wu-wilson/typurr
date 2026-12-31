import React from 'react';
import { useNavigate } from 'react-router';

import { Button } from '../common/Button';

import { useBreakpoint } from '../../hooks/useBreakpoint';
import { usePlayer } from '../../store/player';
import { useTestOptions } from '../../store/test';

import type { DoneChallenge } from '../../types/challenge';

interface RematchButtonProps {
  challenge: DoneChallenge;
  coming?: boolean;
}

export const RematchButton: React.FC<RematchButtonProps> = ({ challenge: { id, kind, them, rematch }, coming = false }) => {
  const phone = useBreakpoint() === 'phone';
  const sub = usePlayer((state) => state.sub);
  const startRematch = useTestOptions((state) => state.startRematch);
  const navigate = useNavigate();
  if (sub === null) return null;
  if (rematch?.turn === 'them') return <p className="flex items-center text-ink-3 max-md:min-h-11 md:px-3.5 md:text-ui">Rematch sent</p>;

  const handleClick = (): void => {
    if (!rematch) startRematch({ sub, of: id, name: them.name, kind });
    navigate(rematch ? `/c/${rematch.id}` : '/');
  };
  const held = coming ? 'invisible' : '';

  if (phone) {
    return (
      <button type="button" onClick={handleClick} className={`lnk min-h-11 ${held}`}>
        Rematch
      </button>
    );
  }
  return (
    <Button variant="secondary" onClick={handleClick} className={held}>
      Rematch
    </Button>
  );
};
