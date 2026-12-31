import React from 'react';

import { usePerchScale } from '../../hooks/usePerchScale';

import type { Reaction } from './reaction';

interface ReactionLineProps {
  reaction: Reaction;
}

export const ReactionLine: React.FC<ReactionLineProps> = ({ reaction }) => {
  const scale = usePerchScale();
  if (!reaction.line) return null;

  return (
    <span className="pb-4 text-balance text-small text-ink-2 md:text-ui" style={{ marginLeft: reaction.reach * scale }}>
      {reaction.line}
    </span>
  );
};
