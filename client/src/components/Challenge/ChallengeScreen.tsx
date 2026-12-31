import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router';

import { ChallengeState } from './ChallengeState';
import { ChallengeTest } from './ChallengeTest';

import { useChallenge } from '../../hooks/useChallenge';

import { focusMain, isFocusLost } from '../../lib/focus';

const ChallengePage: React.FC<{ id: string }> = ({ id }) => {
  const { load, retry } = useChallenge(id);
  const loaded = load.status === 'loaded' ? load.challenge : null;
  const open = loaded?.status === 'open' ? loaded : null;
  const [opened, setOpened] = useState(open);
  if (open && !opened) setOpened(open);

  useEffect(() => {
    if (load.status !== 'loading' && isFocusLost()) focusMain();
  }, [load.status]);

  const state = open ? null : <ChallengeState id={id} load={load} onRetry={retry} />;
  return opened ? <ChallengeTest challenge={opened} own={loaded?.status === 'waiting'} insteadOfReady={state} /> : state;
};

export const ChallengeScreen: React.FC = () => {
  const { id = '' } = useParams();
  return <ChallengePage key={id} id={id} />;
};
