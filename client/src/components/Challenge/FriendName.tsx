import React from 'react';

import { shownName } from '../../lib/format';

interface FriendNameProps {
  name: string | null;
  midSentence?: boolean;
}

export const FriendName: React.FC<FriendNameProps> = ({ name, midSentence = false }) => (
  <bdi className="wrap-anywhere">{shownName(name, midSentence)}</bdi>
);
