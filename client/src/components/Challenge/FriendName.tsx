import React from 'react';

import { shownName } from '../../lib/format';

interface FriendNameProps {
  name: string | null;
  midSentence?: boolean;
  className?: string;
}

export const FriendName: React.FC<FriendNameProps> = ({ name, midSentence = false, className = 'wrap-anywhere' }) => (
  <bdi className={className}>{shownName(name, midSentence)}</bdi>
);
