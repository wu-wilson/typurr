import React from 'react';

import { ChallengeRow } from './ChallengeRow';
import { Button } from '../common/Button';
import { LiveRegion } from '../common/LiveRegion';
import { Message } from '../common/Message';
import { challengeLink } from '../common/places';

import { useShareLink } from '../../hooks/useShareLink';

import { counted } from '../../lib/format';

const DAY_MS = 86_400_000;

function timeLeft(expiresAt: string): string {
  const days = (Date.parse(expiresAt) - Date.now()) / DAY_MS;
  return days < 1 ? 'Less than a day left' : `${counted(Math.round(days), 'day')} left`;
}

interface UnusedLinkProps {
  id: string;
  expiresAt: string;
}

export const UnusedLink: React.FC<UnusedLinkProps> = ({ id, expiresAt }) => {
  const { label, state, share } = useShareLink();
  const line = (
    <>
      {state !== 'failed' && timeLeft(expiresAt)}
      <LiveRegion>
        {state === 'failed' && <Message title="The link didn't copy." />}
        {state === 'copied' && <span className="sr-only">Link copied.</span>}
      </LiveRegion>
    </>
  );

  return (
    <ChallengeRow catId={null} title="Unused link" line={line}>
      <Button size="sm" variant="secondary" onClick={() => share(challengeLink(id))} className="min-w-[82px]">
        {label}
      </Button>
    </ChallengeRow>
  );
};
